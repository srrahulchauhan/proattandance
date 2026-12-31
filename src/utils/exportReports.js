import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';
import {
  calculateDurationFromDates,
  formatDDMMYYYY,
  formatDisplayDate,
  formatMonthLabel,
  getFilterLabel,
} from './dateUtils';
import {
  calculateCompanyDashboardStats,
  calculateEmployeeMonthlySummary,
  formatCurrency,
} from './salaryCalculations';
import {
  evaluateAttendanceAgainstShift,
  formatDurationHM,
  formatShiftTimingLabel,
  getEffectiveShiftForEmployee,
  normalizeWeeklyOff,
} from './shiftUtils';

function formatPDFCurrency(amount) {
  return formatCurrency(amount, 'Rs. ');
}

function getAttendanceMonthName(isoDate) {
  if (!isoDate || typeof isoDate !== 'string') return '';
  const monthKey = isoDate.slice(0, 7);
  if (!/^\d{4}-\d{2}$/.test(monthKey)) return '';
  return formatMonthLabel(monthKey);
}

export function buildAllWorkbookSheets({
  companies,
  currentCompany,
  employees,
  attendanceRecords,
  transactions,
  shifts = [],
  shiftHistory = [],
  activeShiftId = '',
  dateFilter,
  policy,
  todayDate,
}) {
  const curStats = currentCompany
    ? calculateCompanyDashboardStats({
        company: currentCompany,
        employees,
        attendanceRecords,
        transactions,
        dateFilter,
        policy,
        shifts,
        activeShiftId,
      })
    : null;

  const targetMonth = `${dateFilter.year}-${dateFilter.month}`;
  const filterPeriodText = getFilterLabel(dateFilter) || formatMonthLabel(targetMonth) || targetMonth;

  // 1. Dashboard Summary
  const sheet1 = [
    ['Attendance Pro — Dashboard Summary', '', '', ''],
    ['Company Name', currentCompany?.name || 'All Companies', 'Generated On', formatDDMMYYYY(todayDate)],
    ['Filter Period', `${dateFilter.mode.toUpperCase()} (${filterPeriodText})`, 'Status', currentCompany?.status || '—'],
    [],
    ['Metric', 'Value'],
    ['Total Active Employees', curStats?.totalActiveEmployees || 0],
    ['Scheduled Working Days', curStats?.scheduledWorkingDays || curStats?.totalWorkingDays || 26],
    ['Total Worked Days', curStats?.workedDays ?? 0],
    ['Total Present Days', curStats?.totalPresentDays || 0],
    ['Half-Day Attendance', curStats?.halfDayAttendance || 0],
    ['Total Absent Days', curStats?.totalAbsentDays || 0],
    ['Leave Days', curStats?.leaveDays || 0],
    ['On Time Count', curStats?.onTimeCount || 0],
    ['Early Check-in Count', curStats?.earlyCount || 0],
    ['Early Exit Count', curStats?.earlyExitCount || 0],
    ['Total Early Exit (min)', curStats?.totalEarlyExitMinutes || 0],
    ['Total Working Hours', formatDurationHM(curStats?.totalWorkingMinutes || 0)],
    ['Total Overtime', formatDurationHM(curStats?.totalOvertimeMinutes || 0)],
    ['Total Short Hours', formatDurationHM(curStats?.totalShortMinutes || 0)],
    ['Attendance Percentage (%)', `${curStats?.attendancePercentage || 0}%`],
    ['Total Salary Earned', curStats?.totalSalaryEarned || 0],
    ['Total Salary Paid', curStats?.totalSalaryPaid || 0],
    ['Pending Salary', curStats?.pendingSalary || 0],
    ['Monthly Expenses', curStats?.monthlyExpenses || 0],
    ['Total Transactions', curStats?.totalTransactions || 0],
  ];

  // 2. Company Details
  const sheet2 = [
    [
      'Company ID',
      'Company Name',
      'Status',
      'Location',
      'Department',
      'Designation',
      'Employment Type',
      'Joining Date',
      'Leaving Date',
      'Duration',
      'Monthly Salary',
      'Daily Salary',
      'Working Days',
      'Offer Letter',
    ],
    ...companies.map((c) => [
      c.companyId,
      c.name,
      c.status,
      c.location || '',
      c.department || '',
      c.designation || '',
      c.employmentType || '',
      formatDDMMYYYY(c.joiningDate),
      c.leavingDate ? formatDDMMYYYY(c.leavingDate) : 'Active',
      calculateDurationFromDates(c.joiningDate, c.status === 'Inactive' ? c.leavingDate : todayDate).formatted,
      Number(c.monthlySalary || 0),
      Number(c.dailySalary || 0),
      Number(c.workingDaysPerMonth || 26),
      c.offerLetterReceived || 'No',
    ]),
  ];

  // 3. Employee Details
  const companyMap = new Map(companies.map((c) => [c.companyId, c.name]));
  const scopedEmployees = currentCompany
    ? employees.filter((e) => e.companyId === currentCompany.companyId)
    : employees;

  const sheet3 = [
    [
      'Employee ID',
      'Company',
      'Name',
      'Status',
      'Department',
      'Designation',
      'Assigned Shift',
      'Shift Timing',
      'Weekly Off',
      'Mobile',
      'Email',
      'Joining Date',
      'Monthly Salary',
      'Daily Salary',
      'Working Days',
    ],
    ...scopedEmployees.map((e) => {
      const sh = getEffectiveShiftForEmployee(e, todayDate, shifts, activeShiftId);
      return [
        e.id,
        companyMap.get(e.companyId) || e.company || '',
        e.name,
        e.status,
        e.department || '',
        e.designation || '',
        sh?.name || '—',
        sh ? formatShiftTimingLabel(sh) : '—',
        sh ? normalizeWeeklyOff(sh.weeklyOff).join(', ') : e.weeklyOff || 'Sunday',
        e.mobile || '',
        e.email || '',
        formatDDMMYYYY(e.joiningDate),
        Number(e.monthlySalary || Number(e.dailyRate || 0) * Number(e.monthlyWorkingDays || 26)),
        Number(e.dailyRate || 0),
        Number(e.monthlyWorkingDays || 26),
      ];
    }),
  ];

  // 4. Attendance Records (enriched with shift snapshot + punctuality + early exit + hours)
  const empMap = new Map(employees.map((e) => [e.id, e]));
  const scopedAttendance = (currentCompany
    ? attendanceRecords.filter((r) => r.companyId === currentCompany.companyId)
    : attendanceRecords
  )
    .slice()
    .sort((a, b) => b.date.localeCompare(a.date));

  const sheet4 = [
    [
      'Attendance ID',
      'Date',
      'Month',
      'Marked Time',
      'Company',
      'Employee ID',
      'Employee Name',
      'Status',
      'Saved Shift',
      'Shift Timing',
      'Arrival Status',
      'Early Exit (min)',
      'Working Hours',
      'Overtime',
      'Short Hours',
      'Recalculated',
      'Notes',
    ],
    ...scopedAttendance.map((r) => {
      const emp = empMap.get(r.employeeId);
      const effShift = r.shiftSnapshot || getEffectiveShiftForEmployee(emp, r.date, shifts, activeShiftId);
      const ev = evaluateAttendanceAgainstShift(r, effShift);

      return [
        r.attendanceId || r.id,
        formatDDMMYYYY(r.date),
        getAttendanceMonthName(r.date),
        r.markedTime || '',
        companyMap.get(r.companyId) || '',
        r.employeeId,
        emp?.name || r.employeeId,
        r.status === 'Late' ? 'Present' : r.status,
        ev.shiftName || '—',
        ev.shiftTiming || '—',
        ev.punctualityStatus || '—',
        ev.earlyCheckoutMinutes || 0,
        ev.workingMinutes > 0 ? formatDurationHM(ev.workingMinutes) : '',
        ev.overtimeMinutes > 0 ? formatDurationHM(ev.overtimeMinutes) : '',
        ev.shortMinutes > 0 ? formatDurationHM(ev.shortMinutes) : '',
        r.recalculatedAt ? formatDDMMYYYY(r.recalculatedAt.slice(0, 10)) : 'No',
        r.notes || '',
      ];
    }),
  ];

  // 5. Salary Calculation
  const salaryCalcRows = scopedEmployees.map((emp) => {
    const s = calculateEmployeeMonthlySummary(
      emp,
      attendanceRecords,
      transactions,
      targetMonth,
      policy,
      null,
      shifts,
      activeShiftId
    );
    return [
      emp.id,
      emp.name,
      emp.status,
      Number(emp.dailyRate || 0),
      s.presentDays,
      s.halfDays,
      s.absentDays,
      s.leaveDays,
      s.totalDayUnits,
      s.totalEarnedSalary,
      s.alreadyPaidAmount + s.advanceAmount,
      s.remainingPayableAmount,
      s.scheduledWorkingDays ?? 26,
      s.workedDays ?? 0,
      s.earlyExitCount || 0,
      formatDurationHM(s.totalWorkingMinutes || 0),
      formatDurationHM(s.totalOvertimeMinutes || 0),
      `${s.attendancePct || 0}%`,
    ];
  });
  const sheet5 = [
    [
      'Employee ID',
      'Employee Name',
      'Status',
      'Daily Rate',
      'Present',
      'Half Day',
      'Absent',
      'Leave',
      'Day Units',
      'Earned Salary',
      'Paid + Advance',
      'Pending Salary',
      'Working Days',
      'Worked Days',
      'Early Exit',
      'Working Hours',
      'Overtime',
      'Attendance %',
    ],
    ...salaryCalcRows,
  ];
  if (salaryCalcRows.length > 0) {
    const lastRow = salaryCalcRows.length + 1;
    sheet5.push([
      'TOTAL',
      '',
      '',
      '',
      { f: `SUM(E2:E${lastRow})` },
      { f: `SUM(F2:F${lastRow})` },
      { f: `SUM(G2:G${lastRow})` },
      { f: `SUM(H2:H${lastRow})` },
      { f: `SUM(I2:I${lastRow})` },
      { f: `SUM(J2:J${lastRow})` },
      { f: `SUM(K2:K${lastRow})` },
      { f: `SUM(L2:L${lastRow})` },
      '',
      { f: `SUM(N2:N${lastRow})` },
      { f: `SUM(O2:O${lastRow})` },
      '',
      '',
      '',
    ]);
  }

  // 6. Salary Payments
  const scopedTx = (currentCompany
    ? transactions.filter((t) => t.companyId === currentCompany.companyId)
    : transactions
  )
    .slice()
    .sort((a, b) => b.date.localeCompare(a.date));

  const salaryPayments = scopedTx.filter(
    (t) => t.type === 'Salary Payment' || t.type === 'Advance'
  );
  const sheet6 = [
    ['Transaction ID', 'Transaction No', 'Date', 'Employee', 'Type', 'Method', 'Amount', 'Status', 'Description'],
    ...salaryPayments.map((t) => [
      t.transactionId,
      t.transactionNumber,
      formatDDMMYYYY(t.date),
      empMap.get(t.employeeId)?.name || t.employeeId || '—',
      t.type,
      t.paymentMethod || 'Bank Transfer',
      Number(t.amount || 0),
      t.status || 'Paid',
      t.description || '',
    ]),
  ];

  // 7. Pending Payments
  const pendingRows = salaryCalcRows.filter((r) => r[11] > 0);
  const sheet7 = [
    ['Employee ID', 'Employee Name', 'Earned Salary', 'Paid + Advance', 'Pending Payable'],
    ...pendingRows.map((r) => [r[0], r[1], r[9], r[10], r[11]]),
  ];

  // 8. Transaction History
  const sheet8 = [
    ['Transaction ID', 'Transaction No', 'Date', 'Company', 'Employee', 'Type', 'Method', 'Amount', 'Status', 'Description'],
    ...scopedTx.map((t) => [
      t.transactionId,
      t.transactionNumber,
      formatDDMMYYYY(t.date),
      companyMap.get(t.companyId) || '',
      empMap.get(t.employeeId)?.name || 'Company Expense',
      t.type,
      t.paymentMethod || 'Other',
      Number(t.amount || 0),
      t.status || 'Completed',
      t.description || '',
    ]),
  ];

  // 9. Monthly Summary
  const sheet9 = [
    [
      'Month',
      'Earned Salary',
      'Paid Salary',
      'Pending Salary',
      'Expenses',
      'Present',
      'Half Day',
      'Absent',
      'Leave',
      'Early Exit',
      'Working Hours',
      'Overtime Hours',
      'Attendance %',
    ],
    ...(curStats?.yearlyOverview || []).map((m) => [
      formatMonthLabel(m.monthKey) || m.monthKey,
      m.earned,
      m.paid,
      m.pending,
      m.expense,
      m.present || 0,
      m.halfDay || 0,
      m.absent || 0,
      m.leave || 0,
      m.earlyExit || 0,
      m.workingHours || 0,
      m.overtimeHours || 0,
      `${m.attendancePct || 0}%`,
    ]),
  ];

  // 10. Yearly Summary
  const yearTotals = (curStats?.yearlyOverview || []).reduce(
    (acc, m) => ({
      earned: acc.earned + m.earned,
      paid: acc.paid + m.paid,
      pending: acc.pending + m.pending,
      expense: acc.expense + m.expense,
    }),
    { earned: 0, paid: 0, pending: 0, expense: 0 }
  );
  const sheet10 = [
    ['Year', 'Company', 'Total Earned', 'Total Paid', 'Total Pending', 'Total Expenses'],
    [
      dateFilter.year,
      currentCompany?.name || 'All',
      yearTotals.earned,
      yearTotals.paid,
      yearTotals.pending,
      yearTotals.expense,
    ],
  ];

  // 11. Employment History
  const sheet11 = [
    ['Company ID', 'Company Name', 'Designation', 'Department', 'Joining Date', 'Leaving Date', 'Duration', 'Monthly Salary', 'Offer Letter', 'Status'],
    ...companies
      .slice()
      .sort((a, b) => (b.joiningDate || '').localeCompare(a.joiningDate || ''))
      .map((c) => [
        c.companyId,
        c.name,
        c.designation || '',
        c.department || '',
        formatDDMMYYYY(c.joiningDate),
        c.leavingDate ? formatDDMMYYYY(c.leavingDate) : 'Present',
        calculateDurationFromDates(c.joiningDate, c.status === 'Inactive' ? c.leavingDate : todayDate).formatted,
        Number(c.monthlySalary || 0),
        c.offerLetterReceived || 'No',
        c.status,
      ]),
  ];

  // 12. Shift Master
  const sheet12 = [
    ['Shift ID', 'Shift Name', 'Type', 'Start / End (12h)', 'Break (min)', 'Grace (min)', 'Weekly Off', 'Overnight', 'Status', 'Notes'],
    ...(shifts || []).map((sh) => [
      sh.shiftId,
      sh.name,
      sh.type,
      formatShiftTimingLabel(sh),
      Number(sh.breakDuration || 0),
      Number(sh.gracePeriod || 0),
      normalizeWeeklyOff(sh.weeklyOff).join(', '),
      formatShiftTimingLabel(sh).includes('(+1d)') ? 'Yes' : 'No',
      sh.status || 'Active',
      sh.notes || '',
    ]),
  ];

  // 13. Shift Change History (all employee individual shift changes + month updates + company shift changes)
  const combinedHistory = [
    ...scopedEmployees.flatMap((emp) =>
      (Array.isArray(emp.shiftHistory) ? emp.shiftHistory : []).map((h) => ({
        scope: h.isMonthRecalculation ? 'Month Shift Update' : 'Employee',
        empId: emp.id,
        empName: emp.name,
        changeDate: h.changeDate || h.effectiveFrom || '',
        effectiveFrom: h.effectiveFrom || h.changeDate || '',
        effectiveUntil: h.effectiveUntil || '',
        targetMonth: h.targetMonth || '—',
        affectedRecords: h.isMonthRecalculation ? h.affectedRecordsCount ?? 0 : '—',
        prevName: h.previousShiftName || '—',
        prevTiming: h.previousShiftTiming || '',
        newName: h.newShiftName || '—',
        newTiming: h.newShiftTiming || '',
        notes: h.notes || '',
      }))
    ),
    ...(shiftHistory || []).map((h) => ({
      scope: 'Company Default',
      empId: 'ALL',
      empName: companyMap.get(h.companyId) || 'Company',
      changeDate: h.changeDate || '',
      effectiveFrom: h.effectiveDate || h.changeDate || '',
      effectiveUntil: '',
      targetMonth: '—',
      affectedRecords: '—',
      prevName: h.previousShiftName || '—',
      prevTiming: h.previousShiftTiming || '',
      newName: h.newShiftName || '—',
      newTiming: h.newShiftTiming || '',
      notes: h.notes || '',
    })),
  ].sort((a, b) => (b.changeDate || '').localeCompare(a.changeDate || ''));

  const sheet13 = [
    [
      'Scope',
      'Employee ID',
      'Name',
      'Change Date',
      'Target Month',
      'Records Recalculated',
      'Previous Shift',
      'Previous Timing',
      'New Shift',
      'New Timing',
      'Effective From',
      'Effective Until',
      'Notes',
    ],
    ...combinedHistory.map((h) => [
      h.scope,
      h.empId,
      h.empName,
      formatDDMMYYYY(h.changeDate),
      h.targetMonth,
      h.affectedRecords,
      h.prevName,
      h.prevTiming,
      h.newName,
      h.newTiming,
      formatDDMMYYYY(h.effectiveFrom),
      h.effectiveUntil ? formatDDMMYYYY(h.effectiveUntil) : 'Ongoing',
      h.notes,
    ]),
  ];

  return [
    { name: 'Dashboard Summary', data: sheet1, currencyCols: [1] },
    { name: 'Company Details', data: sheet2, currencyCols: [10, 11] },
    { name: 'Employee Details', data: sheet3, currencyCols: [12, 13] },
    { name: 'Attendance Records', data: sheet4, currencyCols: [] },
    { name: 'Salary Calculation', data: sheet5, currencyCols: [3, 9, 10, 11] },
    { name: 'Salary Payments', data: sheet6, currencyCols: [6] },
    { name: 'Pending Payments', data: sheet7, currencyCols: [2, 3, 4] },
    { name: 'Transaction History', data: sheet8, currencyCols: [7] },
    { name: 'Monthly Summary', data: sheet9, currencyCols: [1, 2, 3, 4] },
    { name: 'Yearly Summary', data: sheet10, currencyCols: [2, 3, 4, 5] },
    { name: 'Employment History', data: sheet11, currencyCols: [7] },
    { name: 'Shift Master', data: sheet12, currencyCols: [] },
    { name: 'Shift History', data: sheet13, currencyCols: [] },
  ];
}

export function exportCompleteExcelWorkbook(params) {
  const sheets = buildAllWorkbookSheets(params);
  const workbook = XLSX.utils.book_new();

  for (const s of sheets) {
    const ws = XLSX.utils.aoa_to_sheet(s.data);
    const colCount = Math.max(...s.data.map((r) => r.length), 2);
    ws['!cols'] = Array.from({ length: colCount }, (_, idx) => {
      let maxLen = 12;
      for (const row of s.data) {
        const cellVal = row[idx];
        const str =
          cellVal && typeof cellVal === 'object' && cellVal.f
            ? '12345678'
            : String(cellVal ?? '');
        if (str.length + 3 > maxLen) maxLen = Math.min(34, str.length + 3);
      }
      return { wch: maxLen };
    });

    // Freeze first header row and enable AutoFilter
    ws['!views'] = [{ state: 'frozen', ySplit: 1 }];
    if (s.data.length > 1) {
      const range = XLSX.utils.decode_range(ws['!ref']);
      ws['!autofilter'] = {
        ref: XLSX.utils.encode_range({ s: { r: 0, c: 0 }, e: range.e }),
      };

      // Apply INR currency formatting to numeric currency columns
      for (let r = 1; r <= range.e.r; r += 1) {
        for (const c of s.currencyCols || []) {
          const ref = XLSX.utils.encode_cell({ r, c });
          if (ws[ref] && (typeof ws[ref].v === 'number' || ws[ref].f)) {
            ws[ref].z = '"₹"#,##0';
          }
        }
      }
    }

    XLSX.utils.book_append_sheet(workbook, ws, s.name.slice(0, 31));
  }

  const fileCompany = (params.currentCompany?.name || 'Payroll')
    .replace(/[^a-z0-9]+/gi, '_')
    .toLowerCase();
  const periodLabel = (
    getFilterLabel(params.dateFilter) ||
    formatMonthLabel(`${params.dateFilter.year}-${params.dateFilter.month}`) ||
    `${params.dateFilter.year}_${params.dateFilter.month}`
  )
    .replace(/[^a-z0-9]+/gi, '_')
    .replace(/^_+|_+$/g, '')
    .toLowerCase();
  const filename = `${fileCompany}_complete_report_${periodLabel}.xlsx`;
  XLSX.writeFile(workbook, filename);
  return filename;
}

export function exportAttendanceHistoryExcel({
  records,
  companies = [],
  employees = [],
  shifts = [],
  activeShiftId = '',
  companyName = 'All_Companies',
  periodLabel = 'complete_history',
}) {
  const companyMap = new Map(companies.map((c) => [c.companyId, c.name]));
  const empMap = new Map(employees.map((e) => [e.id, e]));

  const sorted = (records || [])
    .slice()
    .sort((a, b) => {
      const dateCmp = (b.date || '').localeCompare(a.date || '');
      if (dateCmp !== 0) return dateCmp;
      return (b.updatedAt || b.markedAt || '').localeCompare(a.updatedAt || a.markedAt || '');
    });

  const headers = [
    'Date',
    'Month',
    'Marked Time',
    'Employee ID',
    'Employee Name',
    'Company',
    'Status',
    'Saved Shift',
    'Shift Timing',
    'Arrival Status',
    'Early Exit (min)',
    'Working Hours',
    'Overtime',
    'Short Hours',
    'Recalculated',
    'Notes',
  ];

  const rows = sorted.map((r) => {
    const emp = empMap.get(r.employeeId);
    const effShift =
      r.shiftSnapshot || getEffectiveShiftForEmployee(emp, r.date, shifts, activeShiftId);
    const ev = evaluateAttendanceAgainstShift(r, effShift);

    return [
      formatDDMMYYYY(r.date),
      getAttendanceMonthName(r.date),
      r.markedTime || '',
      r.employeeId,
      emp?.name || r.employeeId,
      companyMap.get(r.companyId) || '',
      r.status === 'Late' ? 'Present' : r.status,
      ev.shiftName || '—',
      ev.shiftTiming || '—',
      ev.punctualityStatus || '—',
      ev.earlyCheckoutMinutes || 0,
      ev.workingMinutes > 0 ? formatDurationHM(ev.workingMinutes) : '',
      ev.overtimeMinutes > 0 ? formatDurationHM(ev.overtimeMinutes) : '',
      ev.shortMinutes > 0 ? formatDurationHM(ev.shortMinutes) : '',
      r.recalculatedAt ? formatDDMMYYYY(r.recalculatedAt.slice(0, 10)) : 'No',
      r.notes || '',
    ];
  });

  const aoa = [headers, ...rows];
  const ws = XLSX.utils.aoa_to_sheet(aoa);
  ws['!cols'] = headers.map((header, idx) => {
    let maxLen = Math.max(12, header.length + 3);
    for (const row of rows) {
      const str = String(row[idx] ?? '');
      if (str.length + 3 > maxLen) maxLen = Math.min(44, str.length + 3);
    }
    return { wch: maxLen };
  });
  ws['!views'] = [{ state: 'frozen', ySplit: 1 }];

  if (rows.length > 0) {
    const range = XLSX.utils.decode_range(ws['!ref']);
    ws['!autofilter'] = {
      ref: XLSX.utils.encode_range({ s: { r: 0, c: 0 }, e: range.e }),
    };
  }

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Attendance History');

  const safeCompany = String(companyName || 'attendance')
    .replace(/[^a-z0-9]+/gi, '_')
    .toLowerCase();
  const safePeriod = String(periodLabel || 'history')
    .replace(/[^a-z0-9]+/gi, '_')
    .toLowerCase();
  const filename = `${safeCompany}_attendance_${safePeriod}.xlsx`;
  XLSX.writeFile(wb, filename);
  return filename;
}

export function exportSingleSheetExcel({ sheetName, columns, rows, filename }) {
  const aoa = [columns, ...rows];
  const ws = XLSX.utils.aoa_to_sheet(aoa);
  ws['!cols'] = columns.map((c) => ({ wch: Math.max(14, c.length + 4) }));
  ws['!views'] = [{ state: 'frozen', ySplit: 1 }];
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, sheetName.slice(0, 31));
  XLSX.writeFile(wb, filename.endsWith('.xlsx') ? filename : `${filename}.xlsx`);
}

export function exportProfessionalPDF({
  company,
  reportTitle,
  periodLabel,
  todayDate,
  dashboardStats,
  columns,
  rows,
  transactions,
  employees,
  filename,
}) {
  const doc = new jsPDF({
    orientation: columns.length > 6 ? 'landscape' : 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();

  // Header Banner
  doc.setFillColor(22, 104, 227);
  doc.rect(0, 0, pageWidth, 26, 'F');

  if (company?.logo && company.logo.startsWith('data:image')) {
    try {
      doc.addImage(company.logo, 'PNG', 12, 4, 16, 16);
    } catch {
      // Ignore invalid image format
    }
  }

  const titleX = company?.logo ? 32 : 14;
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(15);
  doc.setFont('helvetica', 'bold');
  doc.text(company?.name || 'Attendance Pro SaaS', titleX, 11);

  doc.setFontSize(9.5);
  doc.setFont('helvetica', 'normal');
  doc.text(`${reportTitle}  |  Period: ${periodLabel}`, titleX, 18);
  doc.text(`Generated: ${formatDisplayDate(todayDate)}`, pageWidth - 14, 18, {
    align: 'right',
  });

  let cursorY = 33;

  // Dashboard Summary Strip
  if (dashboardStats) {
    doc.setTextColor(15, 23, 42);
    doc.setFontSize(10.5);
    doc.setFont('helvetica', 'bold');
    doc.text('Executive Summary', 14, cursorY);
    cursorY += 3;

    autoTable(doc, {
      startY: cursorY,
      head: [
        [
          'Active Staff',
          'Present / Half / Abs',
          'Attendance %',
          'Earned Salary',
          'Paid Salary',
          'Pending Salary',
          'Expenses',
        ],
      ],
      body: [
        [
          String(dashboardStats.totalActiveEmployees),
          `${dashboardStats.totalPresentDays}P / ${dashboardStats.halfDayAttendance}H / ${dashboardStats.totalAbsentDays}A`,
          `${dashboardStats.attendancePercentage}%`,
          formatPDFCurrency(dashboardStats.totalSalaryEarned),
          formatPDFCurrency(dashboardStats.totalSalaryPaid),
          formatPDFCurrency(dashboardStats.pendingSalary),
          formatPDFCurrency(dashboardStats.monthlyExpenses),
        ],
      ],
      theme: 'grid',
      headStyles: { fillColor: [241, 245, 249], textColor: [30, 41, 59], fontSize: 8 },
      styles: { fontSize: 8.5, cellPadding: 2.5, textColor: [15, 23, 42] },
    });
    cursorY = (doc.lastAutoTable?.finalY || cursorY) + 8;
  }

  // Primary Report Table
  doc.setTextColor(15, 23, 42);
  doc.setFontSize(10.5);
  doc.setFont('helvetica', 'bold');
  doc.text(reportTitle, 14, cursorY);
  cursorY += 3;

  const pdfRows = rows.map((r) =>
    r.map((cell) => String(cell).replace(/₹/g, 'Rs. '))
  );

  autoTable(doc, {
    startY: cursorY,
    head: [columns],
    body: pdfRows.length > 0 ? pdfRows : [['No records for selected filter']],
    theme: 'grid',
    headStyles: {
      fillColor: [22, 104, 227],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 8.5,
    },
    styles: {
      fontSize: 8,
      cellPadding: 2.5,
      textColor: [15, 23, 42],
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252],
    },
  });

  cursorY = (doc.lastAutoTable?.finalY || cursorY) + 8;

  // Transaction History Section
  if (transactions && transactions.length > 0) {
    const empMap = new Map((employees || []).map((e) => [e.id, e.name]));
    doc.setFontSize(10.5);
    doc.setFont('helvetica', 'bold');
    doc.text('Transaction History', 14, cursorY);
    cursorY += 3;

    autoTable(doc, {
      startY: cursorY,
      head: [['Txn No', 'Date', 'Employee', 'Type', 'Method', 'Amount', 'Status']],
      body: transactions.slice(0, 40).map((t) => [
        t.transactionNumber || t.transactionId,
        formatDDMMYYYY(t.date),
        empMap.get(t.employeeId) || 'Company Expense',
        t.type,
        t.paymentMethod || 'Bank Transfer',
        formatPDFCurrency(t.amount),
        t.status || 'Paid',
      ]),
      theme: 'grid',
      headStyles: { fillColor: [30, 41, 59], textColor: [255, 255, 255], fontSize: 8 },
      styles: { fontSize: 7.8, cellPadding: 2.2 },
    });
  }

  // Page Numbers & Footer on Every Page
  const totalPages = doc.internal.getNumberOfPages();
  for (let i = 1; i <= totalPages; i += 1) {
    doc.setPage(i);
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text(
      `${company?.name || 'Attendance Pro'} • Confidential Payroll Report`,
      14,
      pageHeight - 8
    );
    doc.text(`Page ${i} of ${totalPages}`, pageWidth - 14, pageHeight - 8, {
      align: 'right',
    });
  }

  doc.save(filename.endsWith('.pdf') ? filename : `${filename}.pdf`);
}

export async function exportToGoogleSheetsAPI({ accessToken, params }) {
  if (!accessToken) {
    const fallbackFile = exportCompleteExcelWorkbook(params);
    return {
      ok: false,
      fallbackUsed: true,
      filename: fallbackFile,
      message:
        'Google OAuth token not connected — downloaded multi-sheet Excel (.xlsx) fallback ready to import into Google Sheets.',
    };
  }

  const sheets = buildAllWorkbookSheets(params);
  const title = `${params.currentCompany?.name || 'AttendancePro'} Payroll (${
    params.dateFilter.year
  }-${params.dateFilter.month})`;

  const createRes = await fetch('https://sheets.googleapis.com/v4/spreadsheets', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      properties: { title },
      sheets: sheets.map((s) => ({ properties: { title: s.name.slice(0, 31) } })),
    }),
  });

  if (!createRes.ok) {
    const fallbackFile = exportCompleteExcelWorkbook(params);
    return {
      ok: false,
      fallbackUsed: true,
      filename: fallbackFile,
      message:
        'Google Sheets API authorization expired/unavailable — downloaded Excel (.xlsx) fallback instead.',
    };
  }

  const created = await createRes.json();
  const spreadsheetId = created.spreadsheetId;

  const valueData = sheets.map((s) => ({
    range: `'${s.name.slice(0, 31)}'!A1`,
    values: s.data.map((row) =>
      row.map((cell) =>
        cell && typeof cell === 'object' && cell.f ? `=${cell.f}` : cell
      )
    ),
  }));

  await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values:batchUpdate`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        valueInputOption: 'USER_ENTERED',
        data: valueData,
      }),
    }
  );

  return {
    ok: true,
    fallbackUsed: false,
    spreadsheetUrl: created.spreadsheetUrl,
    message: 'Exported all 13 formatted worksheets directly to Google Sheets!',
  };
}

/**
 * Exports Shift Change History (company-level and/or employee-level) to Excel (.xlsx).
 */
export function exportShiftHistoryExcel({
  shiftHistory = [],
  employees = [],
  companyName = 'Attendance_Pro',
}) {
  const empRows = (employees || []).flatMap((emp) =>
    (Array.isArray(emp.shiftHistory) ? emp.shiftHistory : []).map((h) => ({
      scope: h.isMonthRecalculation ? 'Month Shift Update' : 'Employee',
      employeeId: emp.id,
      employeeName: emp.name,
      changeDate: h.changeDate || h.effectiveFrom || '',
      targetMonth: h.targetMonth || '—',
      affectedRecords: h.isMonthRecalculation ? h.affectedRecordsCount ?? 0 : '—',
      previousShiftName: h.previousShiftName || '—',
      previousShiftTiming: h.previousShiftTiming || '',
      newShiftName: h.newShiftName || '—',
      newShiftTiming: h.newShiftTiming || '',
      effectiveFrom: h.effectiveFrom || h.changeDate || '',
      effectiveUntil: h.effectiveUntil || '',
      notes: h.notes || '',
    }))
  );

  const compRows = (shiftHistory || []).map((h) => ({
    scope: 'Company Default',
    employeeId: 'ALL',
    employeeName: companyName,
    changeDate: h.changeDate || '',
    targetMonth: '—',
    affectedRecords: '—',
    previousShiftName: h.previousShiftName || '—',
    previousShiftTiming: h.previousShiftTiming || '',
    newShiftName: h.newShiftName || '—',
    newShiftTiming: h.newShiftTiming || '',
    effectiveFrom: h.effectiveDate || h.changeDate || '',
    effectiveUntil: '',
    notes: h.notes || '',
  }));

  const merged = [...empRows, ...compRows].sort((a, b) =>
    (b.changeDate || '').localeCompare(a.changeDate || '')
  );

  const headers = [
    'Scope',
    'Employee ID',
    'Employee Name',
    'Change Date',
    'Target Month',
    'Records Recalculated',
    'Previous Shift',
    'Previous Timing',
    'New Shift',
    'New Timing',
    'Effective From',
    'Effective Until',
    'Notes',
  ];

  const rows = merged.map((h) => [
    h.scope,
    h.employeeId,
    h.employeeName,
    formatDDMMYYYY(h.changeDate),
    h.targetMonth,
    h.affectedRecords,
    h.previousShiftName,
    h.previousShiftTiming,
    h.newShiftName,
    h.newShiftTiming,
    formatDDMMYYYY(h.effectiveFrom),
    h.effectiveUntil ? formatDDMMYYYY(h.effectiveUntil) : 'Ongoing',
    h.notes,
  ]);

  const safeName = String(companyName || 'shift_history')
    .replace(/[^a-z0-9]+/gi, '_')
    .toLowerCase();
  const filename = `${safeName}_shift_history.xlsx`;
  exportSingleSheetExcel({
    sheetName: 'Shift History',
    columns: headers,
    rows,
    filename,
  });
  return filename;
}

/**
 * Exports a dedicated multi-sheet Excel workbook for a single employee (or all employees)
 * containing:
 * 1. Employee Shift Summary (current shift, timings, early exit counts, hours, overtime, attendance %)
 * 2. Attendance with Saved Shift Snapshots
 * 3. Shift Change History
 */
export function exportEmployeeShiftReportExcel({
  employees = [],
  attendanceRecords = [],
  shifts = [],
  activeShiftId = '',
  companyName = 'Attendance_Pro',
  label = 'all_employees',
  todayDate = '',
}) {
  const empMap = new Map((employees || []).map((e) => [e.id, e]));

  // Sheet 1: Employee Shift Summary
  const summaryHeaders = [
    'Employee ID',
    'Employee Name',
    'Department',
    'Current Shift',
    'Shift Type',
    'Start / End (12h)',
    'Overnight',
    'Break (min)',
    'Grace (min)',
    'Weekly Off',
    'Effective From',
    'Effective Until',
    'Shift Status',
    'Present',
    'Half Day',
    'Absent',
    'Leave',
    'Worked Days',
    'Attendance %',
    'Early Exit Count',
    'Early Check-in Count',
    'On Time Count',
    'Total Working Hours',
    'Total Overtime',
    'Total Short Hours',
    'Shift Changes',
  ];

  const summaryRows = (employees || []).map((emp) => {
    const sh = getEffectiveShiftForEmployee(emp, todayDate, shifts, activeShiftId);
    const empAtt = (attendanceRecords || []).filter((r) => r.employeeId === emp.id);
    let present = 0;
    let halfDay = 0;
    let absent = 0;
    let leave = 0;
    let earlyExit = 0;
    let early = 0;
    let onTime = 0;
    let workMins = 0;
    let otMins = 0;
    let shortMins = 0;
    let countable = 0;
    let units = 0;
    empAtt.forEach((r) => {
      const ev = evaluateAttendanceAgainstShift(r, r.shiftSnapshot || sh);
      if (r.status === 'Present' || r.status === 'Late') {
        present += 1;
        countable += 1;
        units += 1;
      } else if (r.status === 'Half Day') {
        halfDay += 1;
        countable += 1;
        units += 0.5;
      } else if (r.status === 'Absent') {
        absent += 1;
        countable += 1;
      } else if (String(r.status || '').includes('Leave')) {
        leave += 1;
        countable += 1;
        if (r.status === 'Paid Leave') units += 1;
      }
      if (ev.isEarlyExit || (ev.earlyCheckoutMinutes || 0) > 0) earlyExit += 1;
      if (ev.isEarly) early += 1;
      if (ev.isOnTime) onTime += 1;
      workMins += ev.workingMinutes || 0;
      otMins += ev.overtimeMinutes || 0;
      shortMins += ev.shortMinutes || 0;
    });

    const workedDays = Math.round((present + halfDay * 0.5) * 10) / 10;
    const pct = countable > 0 ? Math.round((units / countable) * 100) : 0;
    const timing = sh ? formatShiftTimingLabel(sh) : '—';
    return [
      emp.id,
      emp.name,
      emp.department || '',
      sh?.name || 'Not Assigned',
      sh?.type || '—',
      timing,
      timing.includes('(+1d)') ? 'Yes' : 'No',
      sh?.breakDuration ?? 0,
      sh?.gracePeriod ?? 0,
      sh ? normalizeWeeklyOff(sh.weeklyOff).join(', ') : '',
      emp.assignedShift?.effectiveFrom ? formatDDMMYYYY(emp.assignedShift.effectiveFrom) : '—',
      emp.assignedShift?.effectiveUntil ? formatDDMMYYYY(emp.assignedShift.effectiveUntil) : 'Ongoing',
      emp.assignedShift?.status || 'Active',
      present,
      halfDay,
      absent,
      leave,
      workedDays,
      `${pct}%`,
      earlyExit,
      early,
      onTime,
      formatDurationHM(workMins),
      formatDurationHM(otMins),
      formatDurationHM(shortMins),
      Array.isArray(emp.shiftHistory) ? emp.shiftHistory.length : 0,
    ];
  });

  // Sheet 2: Attendance with Saved Shift Snapshots
  const empIdSet = new Set((employees || []).map((e) => e.id));
  const attHeaders = [
    'Date',
    'Month',
    'Employee ID',
    'Employee Name',
    'Status',
    'Saved Shift',
    'Shift Timing',
    'Arrival Status',
    'Early Exit (min)',
    'Working Hours',
    'Overtime',
    'Short Hours',
    'Recalculated',
    'Notes',
  ];
  const attRows = (attendanceRecords || [])
    .filter((r) => empIdSet.has(r.employeeId))
    .slice()
    .sort((a, b) => (b.date || '').localeCompare(a.date || ''))
    .map((r) => {
      const emp = empMap.get(r.employeeId);
      const eff = r.shiftSnapshot || getEffectiveShiftForEmployee(emp, r.date, shifts, activeShiftId);
      const ev = evaluateAttendanceAgainstShift(r, eff);
      return [
        formatDDMMYYYY(r.date),
        getAttendanceMonthName(r.date),
        r.employeeId,
        emp?.name || r.employeeId,
        r.status === 'Late' ? 'Present' : r.status,
        ev.shiftName || '—',
        ev.shiftTiming || '—',
        ev.punctualityStatus || '—',
        ev.earlyCheckoutMinutes || 0,
        ev.workingMinutes > 0 ? formatDurationHM(ev.workingMinutes) : '',
        ev.overtimeMinutes > 0 ? formatDurationHM(ev.overtimeMinutes) : '',
        ev.shortMinutes > 0 ? formatDurationHM(ev.shortMinutes) : '',
        r.recalculatedAt ? formatDDMMYYYY(r.recalculatedAt.slice(0, 10)) : 'No',
        r.notes || '',
      ];
    });

  // Sheet 3: Employee Shift Change History
  const histHeaders = [
    'Scope',
    'Employee ID',
    'Employee Name',
    'Change Date',
    'Target Month',
    'Records Recalculated',
    'Previous Shift',
    'Previous Timing',
    'New Shift',
    'New Timing',
    'Effective From',
    'Effective Until',
    'Notes',
  ];
  const histRows = (employees || [])
    .flatMap((emp) =>
      (Array.isArray(emp.shiftHistory) ? emp.shiftHistory : []).map((h) => ({
        scope: h.isMonthRecalculation ? 'Month Shift Update' : 'Employee',
        empId: emp.id,
        empName: emp.name,
        ...h,
      }))
    )
    .sort((a, b) => (b.changeDate || '').localeCompare(a.changeDate || ''))
    .map((h) => [
      h.scope,
      h.empId,
      h.empName,
      formatDDMMYYYY(h.changeDate || h.effectiveFrom),
      h.targetMonth || '—',
      h.isMonthRecalculation ? h.affectedRecordsCount ?? 0 : '—',
      h.previousShiftName || '—',
      h.previousShiftTiming || '',
      h.newShiftName || '—',
      h.newShiftTiming || '',
      formatDDMMYYYY(h.effectiveFrom || h.changeDate),
      h.effectiveUntil ? formatDDMMYYYY(h.effectiveUntil) : 'Ongoing',
      h.notes || '',
    ]);

  const wb = XLSX.utils.book_new();
  [
    { name: 'Shift Summary', headers: summaryHeaders, rows: summaryRows },
    { name: 'Attendance & Shifts', headers: attHeaders, rows: attRows },
    { name: 'Shift Change History', headers: histHeaders, rows: histRows },
  ].forEach((s) => {
    const ws = XLSX.utils.aoa_to_sheet([s.headers, ...s.rows]);
    ws['!cols'] = s.headers.map((h) => ({ wch: Math.max(14, h.length + 4) }));
    ws['!views'] = [{ state: 'frozen', ySplit: 1 }];
    if (s.rows.length > 0) {
      const range = XLSX.utils.decode_range(ws['!ref']);
      ws['!autofilter'] = { ref: XLSX.utils.encode_range({ s: { r: 0, c: 0 }, e: range.e }) };
    }
    XLSX.utils.book_append_sheet(wb, ws, s.name.slice(0, 31));
  });

  const safeComp = String(companyName || 'attendance')
    .replace(/[^a-z0-9]+/gi, '_')
    .toLowerCase();
  const safeLabel = String(label || 'employees')
    .replace(/[^a-z0-9]+/gi, '_')
    .toLowerCase();
  const filename = `${safeComp}_shift_report_${safeLabel}.xlsx`;
  XLSX.writeFile(wb, filename);
  return filename;
}

