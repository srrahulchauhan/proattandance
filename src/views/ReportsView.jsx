import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowLeftRight,
  Building2,
  Calendar,
  CalendarCheck,
  ChevronRight,
  Clock,
  FileBarChart2,
  FileSpreadsheet,
  FileText,
  Filter,
  History,
  IndianRupee,
  Search,
  Share2,
  Users,
  Wallet,
  X,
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
import { DateFilterBar } from '../components/DateFilterBar';
import {
  calculateDurationFromDates,
  formatDisplayDate,
  formatMonthLabel,
  getFilterLabel,
} from '../utils/dateUtils';
import {
  exportCompleteExcelWorkbook,
  exportProfessionalPDF,
  exportToGoogleSheetsAPI,
} from '../utils/exportReports';
import {
  calculateAllCompaniesComparison,
  calculateCompanyDashboardStats,
  calculateEmployeeSummaryByFilter,
  formatCurrency,
} from '../utils/salaryCalculations';
import {
  formatDurationHM,
  formatShiftTimingLabel,
  getEffectiveShiftForEmployee,
} from '../utils/shiftUtils';

const REPORT_TYPES = [
  { id: 'daily', label: 'Daily', icon: Calendar },
  { id: 'monthly', label: 'Monthly', icon: CalendarCheck },
  { id: 'yearly', label: 'Yearly', icon: FileBarChart2 },
  { id: 'employee', label: 'Employee-wise', icon: Users },
  { id: 'shifts', label: 'Shift Report', icon: Clock },
  { id: 'shiftHistory', label: 'Shift History', icon: History },
  { id: 'company', label: 'Company-wise', icon: Building2 },
  { id: 'attendance', label: 'Attendance', icon: CalendarCheck },
  { id: 'salary', label: 'Salary', icon: IndianRupee },
  { id: 'payment', label: 'Payments', icon: Wallet },
  { id: 'transaction', label: 'Transactions', icon: ArrowLeftRight },
];

const DONUT_COLORS = ['#16A34A', '#F59E0B', '#EF4444', '#8B5CF6'];

export function ReportsView({
  companies,
  currentCompany,
  employees,
  attendanceRecords,
  transactions,
  shifts = [],
  shiftHistory = [],
  activeShiftId = '',
  dateFilter,
  todayDate,
  policy,
  settings,
  initialReportType,
  onChangeFilter,
  onOpenProfile,
  onOpenMarkModal,
  onNotify,
}) {
  const [reportType, setReportType] = useState(initialReportType || 'employee');
  const [scopeMode, setScopeMode] = useState('current'); // 'current' | 'all'
  const [selectedEmpFilter, setSelectedEmpFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [query, setQuery] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [gsBusy, setGsBusy] = useState(false);

  useEffect(() => {
    if (initialReportType) {
      setReportType(initialReportType);
    }
  }, [initialReportType]);

  // Reset employee filter when company changes
  useEffect(() => {
    setSelectedEmpFilter('All');
  }, [currentCompany?.companyId, scopeMode]);

  const scopedCompanies = useMemo(
    () =>
      scopeMode === 'all'
        ? companies
        : currentCompany
        ? [currentCompany]
        : [],
    [scopeMode, companies, currentCompany]
  );

  const scopedCompanyIds = useMemo(
    () => new Set(scopedCompanies.map((c) => c.companyId)),
    [scopedCompanies]
  );

  const allScopedEmployees = useMemo(
    () => employees.filter((e) => scopedCompanyIds.has(e.companyId)),
    [employees, scopedCompanyIds]
  );

  const filteredEmployees = useMemo(() => {
    const q = query.trim().toLowerCase();
    return allScopedEmployees.filter((e) => {
      if (selectedEmpFilter !== 'All' && e.id !== selectedEmpFilter) return false;
      if (statusFilter === 'Active' || statusFilter === 'Inactive') {
        if (e.status !== statusFilter) return false;
      }
      if (q) {
        return (
          (e.name || '').toLowerCase().includes(q) ||
          (e.id || '').toLowerCase().includes(q) ||
          (e.department || '').toLowerCase().includes(q) ||
          (e.designation || '').toLowerCase().includes(q) ||
          (e.company || '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [allScopedEmployees, selectedEmpFilter, statusFilter, query]);

  const curStats = useMemo(() => {
    if (scopeMode === 'current' && currentCompany) {
      return calculateCompanyDashboardStats({
        company: currentCompany,
        employees,
        attendanceRecords,
        transactions,
        dateFilter,
        policy,
        shifts,
        activeShiftId,
      });
    }
    // Aggregate across all scoped companies
    const agg = {
      totalActiveEmployees: 0,
      totalPresentDays: 0,
      totalAbsentDays: 0,
      halfDayAttendance: 0,
      leaveDays: 0,
      earlyCount: 0,
      onTimeCount: 0,
      earlyExitCount: 0,
      totalEarlyExitMinutes: 0,
      totalWorkingMinutes: 0,
      totalOvertimeMinutes: 0,
      totalShortMinutes: 0,
      workedDays: 0,
      attendancePercentage: 0,
      totalSalaryEarned: 0,
      totalSalaryPaid: 0,
      pendingSalary: 0,
      monthlyExpenses: 0,
      totalTransactions: 0,
      companyTransactions: [],
      employeeCharts: [],
      yearlyOverview: Array.from({ length: 12 }, (_, idx) => ({
        month: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][idx],
        monthKey: `${dateFilter.year}-${String(idx + 1).padStart(2, '0')}`,
        earned: 0,
        paid: 0,
        pending: 0,
        expense: 0,
      })),
    };
    for (const comp of scopedCompanies) {
      const s = calculateCompanyDashboardStats({
        company: comp,
        employees,
        attendanceRecords,
        transactions,
        dateFilter,
        policy,
        shifts,
        activeShiftId,
      });
      agg.totalActiveEmployees += s.totalActiveEmployees;
      agg.totalPresentDays += s.totalPresentDays;
      agg.totalAbsentDays += s.totalAbsentDays;
      agg.halfDayAttendance += s.halfDayAttendance;
      agg.leaveDays += s.leaveDays;
      agg.earlyCount += s.earlyCount || 0;
      agg.onTimeCount += s.onTimeCount || 0;
      agg.earlyExitCount += s.earlyExitCount || 0;
      agg.totalEarlyExitMinutes += s.totalEarlyExitMinutes || 0;
      agg.totalWorkingMinutes += s.totalWorkingMinutes || 0;
      agg.totalOvertimeMinutes += s.totalOvertimeMinutes || 0;
      agg.totalShortMinutes += s.totalShortMinutes || 0;
      agg.workedDays += s.workedDays || 0;
      agg.totalSalaryEarned += s.totalSalaryEarned;
      agg.totalSalaryPaid += s.totalSalaryPaid;
      agg.pendingSalary += s.pendingSalary;
      agg.monthlyExpenses += s.monthlyExpenses;
      agg.totalTransactions += s.totalTransactions;
      agg.companyTransactions.push(...s.companyTransactions);
      agg.employeeCharts.push(...s.employeeCharts);
      s.yearlyOverview.forEach((m, idx) => {
        agg.yearlyOverview[idx].earned += m.earned;
        agg.yearlyOverview[idx].paid += m.paid;
        agg.yearlyOverview[idx].pending += m.pending;
        agg.yearlyOverview[idx].expense += m.expense;
      });
    }
    const marks =
      agg.totalPresentDays + agg.halfDayAttendance + agg.totalAbsentDays + agg.leaveDays;
    agg.attendancePercentage =
      marks > 0
        ? Math.round(
            ((agg.totalPresentDays + agg.halfDayAttendance * 0.5) / marks) * 100
          )
        : 0;
    return agg;
  }, [
    scopeMode,
    currentCompany,
    scopedCompanies,
    employees,
    attendanceRecords,
    transactions,
    dateFilter,
    policy,
    shifts,
    activeShiftId,
  ]);

  const companiesComp = useMemo(
    () =>
      calculateAllCompaniesComparison({
        companies,
        employees,
        attendanceRecords,
        transactions,
        dateFilter,
        policy,
      }),
    [companies, employees, attendanceRecords, transactions, dateFilter, policy]
  );

  const empMap = useMemo(
    () => new Map(employees.map((e) => [e.id, e.name])),
    [employees]
  );
  const compMap = useMemo(
    () => new Map(companies.map((c) => [c.companyId, c.name])),
    [companies]
  );

  const attendanceDonutData = useMemo(() => {
    const raw = [
      { name: 'Present', value: curStats?.totalPresentDays || 0 },
      { name: 'Half Day', value: curStats?.halfDayAttendance || 0 },
      { name: 'Absent', value: curStats?.totalAbsentDays || 0 },
      { name: 'Leave', value: curStats?.leaveDays || 0 },
    ].filter((d) => d.value > 0);
    return raw;
  }, [curStats]);

  // Filtered employee chart data honoring search/employee/status filter
  const chartEmployees = useMemo(() => {
    const ids = new Set(filteredEmployees.map((e) => e.id));
    return (curStats?.employeeCharts || []).filter((c) => ids.has(c.employeeId));
  }, [curStats, filteredEmployees]);

  // Build dynamic report rows + footer summary
  const reportPayload = useMemo(() => {
    if (reportType === 'daily') {
      const targetDate = dateFilter.date || todayDate;
      const columns = ['ID', 'Employee', 'Company', 'Status', 'Units', 'Daily Rate', 'Earned'];
      const entries = filteredEmployees.map((emp) => {
        const rec = attendanceRecords.find(
          (r) =>
            r.companyId === emp.companyId &&
            r.employeeId === emp.id &&
            r.date === targetDate
        );
        const s = calculateEmployeeSummaryByFilter(
          emp,
          rec ? [rec] : [],
          transactions,
          { mode: 'daily', date: targetDate },
          policy
        );
        return {
          emp,
          rec,
          s,
          row: [
            emp.id,
            emp.name,
            compMap.get(emp.companyId) || emp.company || '—',
            rec ? rec.status : 'Not Marked',
            String(s.totalDayUnits),
            formatCurrency(emp.dailyRate),
            formatCurrency(s.totalEarnedSalary),
          ],
        };
      });

      const filteredEntries =
        statusFilter === 'Paid'
          ? entries.filter((x) => x.s.totalEarnedSalary > 0)
          : statusFilter === 'Pending'
          ? entries.filter((x) => x.s.totalEarnedSalary === 0)
          : entries;

      const totalEarned = filteredEntries.reduce((acc, x) => acc + x.s.totalEarnedSalary, 0);
      return {
        title: `Daily Report (${formatDisplayDate(targetDate)})`,
        columns,
        rows: filteredEntries.map((x) => x.row),
        footerTotal: formatCurrency(totalEarned),
        targetDate,
      };
    }

    if (reportType === 'yearly') {
      const columns = ['Month', 'Earned Salary', 'Paid Salary', 'Pending Salary', 'Expenses'];
      const rows = (curStats?.yearlyOverview || []).map((m) => [
        formatMonthLabel(m.monthKey) || m.monthKey,
        formatCurrency(m.earned),
        formatCurrency(m.paid),
        formatCurrency(m.pending),
        formatCurrency(m.expense),
      ]);
      const totalYear = (curStats?.yearlyOverview || []).reduce((s, m) => s + m.earned, 0);
      return {
        title: `Yearly Report (${dateFilter.year})`,
        columns,
        rows,
        footerTotal: formatCurrency(totalYear),
      };
    }

    if (reportType === 'company') {
      const q = query.trim().toLowerCase();
      const list = companiesComp.filter((c) => {
        if (statusFilter === 'Active' || statusFilter === 'Inactive') {
          if (c.status !== statusFilter) return false;
        }
        if (q) return c.name.toLowerCase().includes(q);
        return true;
      });
      const columns = [
        'Company',
        'Status',
        'Active Staff',
        'Earned',
        'Paid',
        'Pending',
        'Expenses',
      ];
      const rows = list.map((c) => [
        c.name,
        c.status,
        String(c.activeEmployees),
        formatCurrency(c.earned),
        formatCurrency(c.paid),
        formatCurrency(c.pending),
        formatCurrency(c.expenses),
      ]);
      const totalEarned = list.reduce((s, c) => s + c.earned, 0);
      return {
        title: `Company-wise Report (${getFilterLabel(dateFilter)})`,
        columns,
        rows,
        footerTotal: formatCurrency(totalEarned),
      };
    }

    if (reportType === 'shifts') {
      const columns = [
        'ID',
        'Employee',
        'Shift Timing',
        'On Time',
        'Early Exit',
        'Working Hours',
        'Overtime',
        'Worked / Sched',
        'Attendance %',
      ];
      let totalWork = 0;
      const rows = filteredEmployees.map((emp) => {
        const refDate =
          dateFilter.mode === 'monthly' && dateFilter.year && dateFilter.month
            ? `${dateFilter.year}-${dateFilter.month}-15`
            : todayDate;
        const sh = getEffectiveShiftForEmployee(emp, refDate, shifts, activeShiftId);
        const s = calculateEmployeeSummaryByFilter(
          emp,
          attendanceRecords,
          transactions,
          dateFilter,
          policy,
          sh,
          shifts,
          activeShiftId
        );
        totalWork += s.totalWorkingMinutes || 0;
        return [
          emp.id,
          emp.name,
          sh ? `${sh.name} (${formatShiftTimingLabel(sh)})` : 'Not Assigned',
          String(s.onTimeCount || 0),
          String(s.earlyExitCount || 0),
          formatDurationHM(s.totalWorkingMinutes || 0),
          formatDurationHM(s.totalOvertimeMinutes || 0),
          `${s.workedDays ?? 0} / ${s.scheduledWorkingDays ?? 26}`,
          `${s.attendancePct}%`,
        ];
      });
      return {
        title: `Employee Shift Report (${getFilterLabel(dateFilter)})`,
        columns,
        rows,
        footerTotal: `${formatDurationHM(totalWork)} Total`,
      };
    }

    if (reportType === 'shiftHistory') {
      const columns = [
        'Scope',
        'Employee',
        'Change Date',
        'Previous Shift',
        'New Shift',
        'Month / Effective',
        'Notes',
      ];
      const combined = [
        ...allScopedEmployees.flatMap((emp) =>
          (Array.isArray(emp.shiftHistory) ? emp.shiftHistory : []).map((h) => ({
            scope: h.isMonthRecalculation ? 'Month Update' : 'Employee',
            name: `${emp.name} (${emp.id})`,
            changeDate: h.changeDate || h.effectiveFrom || '',
            prev: `${h.previousShiftName || '—'} (${h.previousShiftTiming || ''})`,
            next: `${h.newShiftName || '—'} (${h.newShiftTiming || ''})`,
            eff:
              h.isMonthRecalculation && h.targetMonth
                ? `${h.targetMonth} (${h.affectedRecordsCount ?? 0} rec)`
                : formatDisplayDate(h.effectiveFrom || h.changeDate || ''),
            notes: h.notes || '—',
            createdAt: h.createdAt || '',
          }))
        ),
        ...(shiftHistory || []).map((h) => ({
          scope: 'Company Default',
          name: compMap.get(h.companyId) || 'Company Default',
          changeDate: h.changeDate || '',
          prev: h.previousShiftName || '—',
          next: `${h.newShiftName || '—'} (${h.newShiftTiming || ''})`,
          eff: formatDisplayDate(h.effectiveDate || h.changeDate || ''),
          notes: h.notes || '—',
          createdAt: h.createdAt || '',
        })),
      ].sort((a, b) => {
        const cmp = (b.changeDate || '').localeCompare(a.changeDate || '');
        if (cmp !== 0) return cmp;
        return (b.createdAt || '').localeCompare(a.createdAt || '');
      });

      return {
        title: 'Shift Change History Report',
        columns,
        rows: combined.map((item) => [
          item.scope,
          item.name,
          formatDisplayDate(item.changeDate),
          item.prev,
          item.next,
          item.eff,
          item.notes,
        ]),
        footerTotal: `${combined.length} Changes`,
      };
    }

    if (reportType === 'attendance') {
      const columns = [
        'ID',
        'Employee',
        'Present',
        'Half Day',
        'Absent',
        'Leaves',
        'Early Exit',
        'Working Hours',
        'Overtime',
        'Worked / Sched',
        'Attendance %',
      ];
      const rows = filteredEmployees.map((emp) => {
        const s = calculateEmployeeSummaryByFilter(
          emp,
          attendanceRecords,
          transactions,
          dateFilter,
          policy,
          null,
          shifts,
          activeShiftId
        );
        return [
          emp.id,
          emp.name,
          String(s.presentDays),
          String(s.halfDays),
          String(s.absentDays),
          String(s.leaveDays),
          `${s.earlyExitCount || 0}E`,
          formatDurationHM(s.totalWorkingMinutes || 0),
          formatDurationHM(s.totalOvertimeMinutes || 0),
          `${s.workedDays ?? 0} / ${s.scheduledWorkingDays ?? 26}`,
          `${s.attendancePct}%`,
        ];
      });
      return {
        title: `Attendance Report (${getFilterLabel(dateFilter)})`,
        columns,
        rows,
        footerTotal: `${curStats?.attendancePercentage || 0}% Avg`,
      };
    }

    if (reportType === 'payment' || reportType === 'transaction') {
      const q = query.trim().toLowerCase();
      const txs = (curStats?.companyTransactions || [])
        .filter((t) =>
          reportType === 'payment'
            ? t.type === 'Salary Payment' || t.type === 'Advance'
            : true
        )
        .filter((t) => {
          if (selectedEmpFilter !== 'All' && t.employeeId !== selectedEmpFilter) {
            return false;
          }
          if (statusFilter === 'Paid' && t.status !== 'Paid' && t.status !== 'Completed') {
            return false;
          }
          if (statusFilter === 'Pending' && t.status !== 'Pending') {
            return false;
          }
          if (q) {
            const empName = empMap.get(t.employeeId) || '';
            const compName = compMap.get(t.companyId) || '';
            return (
              (t.transactionNumber || '').toLowerCase().includes(q) ||
              empName.toLowerCase().includes(q) ||
              compName.toLowerCase().includes(q) ||
              (t.description || '').toLowerCase().includes(q)
            );
          }
          return true;
        });

      const columns = [
        'Txn No',
        'Date',
        'Employee',
        'Type',
        'Method',
        'Status',
        'Amount',
      ];
      const rows = txs.map((t) => [
        t.transactionNumber,
        formatDisplayDate(t.date),
        empMap.get(t.employeeId) || 'Company Expense',
        t.type,
        t.paymentMethod,
        t.status || 'Paid',
        formatCurrency(t.amount),
      ]);
      const sumAmt = txs.reduce((s, t) => s + Number(t.amount || 0), 0);
      return {
        title:
          reportType === 'payment'
            ? `Payment Report (${getFilterLabel(dateFilter)})`
            : `Transaction Report (${getFilterLabel(dateFilter)})`,
        columns,
        rows,
        footerTotal: formatCurrency(sumAmt),
      };
    }

    if (reportType === 'history') {
      const q = query.trim().toLowerCase();
      const list = companies.filter((c) => {
        if (statusFilter === 'Active' || statusFilter === 'Inactive') {
          if (c.status !== statusFilter) return false;
        }
        if (q) {
          return (
            c.name.toLowerCase().includes(q) ||
            (c.designation || '').toLowerCase().includes(q)
          );
        }
        return true;
      });
      const columns = [
        'Company',
        'Designation',
        'Joining Date',
        'Leaving Date',
        'Duration',
        'Monthly Salary',
        'Offer Letter',
        'Status',
      ];
      const rows = list.map((c) => [
        c.name,
        c.designation || '—',
        formatDisplayDate(c.joiningDate),
        c.status === 'Inactive' && c.leavingDate
          ? formatDisplayDate(c.leavingDate)
          : 'Present',
        calculateDurationFromDates(
          c.joiningDate,
          c.status === 'Inactive' ? c.leavingDate || todayDate : todayDate
        ).formatted,
        formatCurrency(c.monthlySalary),
        c.offerLetterReceived || 'No',
        c.status,
      ]);
      return {
        title: 'Employment History Report',
        columns,
        rows,
        footerTotal: `${list.length} Companies`,
      };
    }

    // employee, monthly, salary
    const columns = [
      'ID',
      'Employee',
      'Daily Rate',
      'Present/Half/Abs',
      'Attendance %',
      'Earned',
      'Paid + Adv',
      'Pending',
    ];
    const calcRows = filteredEmployees
      .map((emp) => ({
        emp,
        s: calculateEmployeeSummaryByFilter(
          emp,
          attendanceRecords,
          transactions,
          dateFilter,
          policy,
          null,
          shifts,
          activeShiftId
        ),
      }))
      .filter(({ s }) => {
        if (statusFilter === 'Pending') return s.remainingPayableAmount > 0;
        if (statusFilter === 'Paid') return s.alreadyPaidAmount + s.advanceAmount > 0;
        return true;
      });

    const rows = calcRows.map(({ emp, s }) => [
      emp.id,
      emp.name,
      formatCurrency(emp.dailyRate),
      `${s.presentDays}P / ${s.halfDays}H / ${s.absentDays}A`,
      `${s.attendancePct}%`,
      formatCurrency(s.totalEarnedSalary),
      formatCurrency(s.alreadyPaidAmount + s.advanceAmount),
      formatCurrency(s.remainingPayableAmount),
    ]);
    const totalEarned = calcRows.reduce((acc, x) => acc + x.s.totalEarnedSalary, 0);
    return {
      title: `${
        reportType === 'monthly'
          ? 'Monthly Report'
          : reportType === 'salary'
          ? 'Salary Report'
          : 'Employee-wise Report'
      } (${getFilterLabel(dateFilter)})`,
      columns,
      rows,
      footerTotal: formatCurrency(totalEarned),
    };
  }, [
    reportType,
    filteredEmployees,
    allScopedEmployees,
    companies,
    companiesComp,
    curStats,
    attendanceRecords,
    transactions,
    shifts,
    shiftHistory,
    activeShiftId,
    dateFilter,
    todayDate,
    policy,
    empMap,
    compMap,
    selectedEmpFilter,
    statusFilter,
    query,
  ]);

  const handleExportPDF = () => {
    exportProfessionalPDF({
      company: scopeMode === 'current' ? currentCompany : { name: 'All Companies Combined' },
      reportTitle: reportPayload.title,
      periodLabel: getFilterLabel(dateFilter),
      todayDate,
      dashboardStats: curStats,
      columns: reportPayload.columns,
      rows: reportPayload.rows,
      transactions: curStats?.companyTransactions || [],
      employees,
      filename: `${
        scopeMode === 'current' ? currentCompany?.name || 'payroll' : 'all_companies'
      }_${reportType}_${dateFilter.year}_${dateFilter.month}.pdf`,
    });
    onNotify(`Downloaded formatted PDF: ${reportPayload.title}`);
  };

  const handleExportCompleteExcel = () => {
    const file = exportCompleteExcelWorkbook({
      companies,
      currentCompany: scopeMode === 'current' ? currentCompany : null,
      employees,
      attendanceRecords,
      transactions,
      shifts,
      shiftHistory,
      activeShiftId,
      dateFilter,
      policy,
      todayDate,
    });
    onNotify(`Exported 13-worksheet Excel workbook: ${file}`);
  };

  const handleGoogleSheets = async () => {
    setGsBusy(true);
    try {
      const res = await exportToGoogleSheetsAPI({
        accessToken: settings?.googleAccessToken,
        params: {
          companies,
          currentCompany: scopeMode === 'current' ? currentCompany : null,
          employees,
          attendanceRecords,
          transactions,
          shifts,
          shiftHistory,
          activeShiftId,
          dateFilter,
          policy,
          todayDate,
        },
      });
      onNotify(res.message);
      if (res.spreadsheetUrl) {
        window.open(res.spreadsheetUrl, '_blank', 'noopener,noreferrer');
      }
    } finally {
      setGsBusy(false);
    }
  };

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Top Header + Responsive Export Buttons */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Reports &amp; Analytics Center
          </h1>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {scopeMode === 'current' ? currentCompany?.name : 'All Companies'} •{' '}
            {getFilterLabel(dateFilter)}
          </p>
        </div>

        <div className="grid grid-cols-3 lg:flex items-center gap-2">
          <button
            type="button"
            onClick={handleExportPDF}
            className="inline-flex items-center justify-center gap-1.5 rounded-2xl border border-red-200 bg-red-50 px-3 py-2.5 text-xs font-bold text-red-700 hover:bg-red-100 active:scale-95 transition dark:border-red-900 dark:bg-red-950/50 dark:text-red-300"
          >
            <FileText size={15} />
            <span>PDF</span>
          </button>
          <button
            type="button"
            onClick={handleExportCompleteExcel}
            className="inline-flex items-center justify-center gap-1.5 rounded-2xl border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-xs font-bold text-emerald-700 hover:bg-emerald-100 active:scale-95 transition dark:border-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-300"
          >
            <FileSpreadsheet size={15} />
            <span>Excel</span>
          </button>
          <button
            type="button"
            disabled={gsBusy}
            onClick={handleGoogleSheets}
            className="inline-flex items-center justify-center gap-1.5 rounded-2xl bg-gradient-to-r from-blue-500 to-indigo-600 px-3 py-2.5 text-xs font-bold text-white shadow-sm disabled:opacity-60 active:scale-95 transition"
          >
            <Share2 size={15} />
            <span className="truncate">{gsBusy ? 'Syncing...' : 'Sheets'}</span>
          </button>
        </div>
      </div>

      {/* Responsive Report Type Strip (Horizontal Scroll on Mobile, 5-Col Grid on Desktop) */}
      <div className="flex lg:grid lg:grid-cols-5 gap-2 overflow-x-auto no-scrollbar pb-1">
        {REPORT_TYPES.map((rt) => {
          const Icon = rt.icon;
          const active = reportType === rt.id;
          return (
            <button
              key={rt.id}
              type="button"
              onClick={() => setReportType(rt.id)}
              className={`flex shrink-0 items-center justify-center gap-2 rounded-2xl px-3.5 py-2.5 text-xs font-bold transition active:scale-95 ${
                active
                  ? 'bg-gradient-to-r from-blue-500 to-indigo-600 text-white shadow-md shadow-blue-600/20'
                  : 'border border-slate-200/90 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
              }`}
            >
              <Icon size={14} className={active ? 'text-white' : 'text-blue-600 dark:text-blue-400'} />
              <span className="whitespace-nowrap">{rt.label}</span>
            </button>
          );
        })}
      </div>

      {/* Unified Cross-Feature Control Panel */}
      <div className="rounded-3xl border border-slate-200/80 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          {/* Company Scope Switcher */}
          <div className="grid grid-cols-2 sm:flex rounded-2xl bg-slate-100 p-1 dark:bg-slate-800 w-full sm:w-auto">
            <button
              type="button"
              onClick={() => setScopeMode('current')}
              className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                scopeMode === 'current'
                  ? 'bg-white text-blue-700 shadow-xs dark:bg-slate-700 dark:text-white'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              {currentCompany?.name || 'Current Company'}
            </button>
            <button
              type="button"
              onClick={() => setScopeMode('all')}
              className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                scopeMode === 'all'
                  ? 'bg-white text-blue-700 shadow-xs dark:bg-slate-700 dark:text-white'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              All Companies ({companies.length})
            </button>
          </div>

          <button
            type="button"
            onClick={() => setShowFilters((s) => !s)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 lg:hidden"
          >
            <Filter size={13} className="text-blue-600" />
            <span>{showFilters ? 'Hide Period Filters' : 'Period & Date Filters'}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 dark:border-slate-700 dark:bg-slate-800">
            <Search size={15} className="text-slate-400 shrink-0" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search employee, company, txn..."
              className="w-full bg-transparent text-xs sm:text-sm font-medium dark:text-white focus:outline-none"
            />
            {query && (
              <button type="button" onClick={() => setQuery('')}>
                <X size={14} className="text-slate-400" />
              </button>
            )}
          </div>

          <select
            value={selectedEmpFilter}
            onChange={(e) => setSelectedEmpFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs sm:text-sm font-bold text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          >
            <option value="All">All Employees ({allScopedEmployees.length})</option>
            {allScopedEmployees.map((emp) => (
              <option key={emp.id} value={emp.id}>
                {emp.name} ({emp.id})
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs sm:text-sm font-bold text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          >
            <option value="All">All Statuses</option>
            <option value="Active">Active Only</option>
            <option value="Inactive">Inactive Only</option>
            <option value="Paid">Paid / Settled</option>
            <option value="Pending">Pending Balance</option>
          </select>
        </div>
      </div>

      {/* Date Filter Bar (Always visible on Desktop, Toggleable on Mobile) */}
      <div className={`${showFilters ? 'block' : 'hidden'} lg:block`}>
        <DateFilterBar dateFilter={dateFilter} onChangeFilter={onChangeFilter} />
      </div>

      {/* Live Report Summary KPI Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {[
          {
            label: 'Total Earned',
            val: formatCurrency(curStats?.totalSalaryEarned || 0),
            cls: 'text-blue-700 dark:text-blue-400',
          },
          {
            label: 'Total Paid',
            val: formatCurrency(curStats?.totalSalaryPaid || 0),
            cls: 'text-emerald-600',
          },
          {
            label: 'Pending Salary',
            val: formatCurrency(curStats?.pendingSalary || 0),
            cls: 'text-orange-600',
          },
          {
            label: 'Attendance %',
            val: `${curStats?.attendancePercentage || 0}%`,
            cls: 'text-green-600 dark:text-green-400',
            isAttendancePct: true,
          },
          {
            label: 'Expenses / Txns',
            val: `${formatCurrency(curStats?.monthlyExpenses || 0)} (${
              curStats?.totalTransactions || 0
            })`,
            cls: 'text-purple-600 dark:text-purple-400 col-span-2 sm:col-span-1',
          },
        ].map((kpi) => (
          <motion.div
            key={kpi.label}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className={`rounded-2xl border p-3.5 shadow-xs ${
              kpi.isAttendancePct && (curStats?.attendancePercentage || 0) >= 100
                ? 'border-green-600 bg-green-600 text-white'
                : 'border-slate-200/80 bg-white dark:border-slate-800 dark:bg-slate-900'
            } ${kpi.cls.includes('col-span-2') ? 'col-span-2 sm:col-span-1' : ''}`}
          >
            <div
              className={`text-[11px] font-bold ${
                kpi.isAttendancePct && (curStats?.attendancePercentage || 0) >= 100
                  ? 'text-green-100'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              {kpi.label}
            </div>
            <div
              className={`mt-1 text-base sm:text-lg font-extrabold tabular-nums ${
                kpi.isAttendancePct && (curStats?.attendancePercentage || 0) >= 100
                  ? 'text-white'
                  : kpi.cls
              }`}
            >
              {kpi.val}
              {kpi.isAttendancePct && (curStats?.attendancePercentage || 0) >= 100 && (
                <span className="ml-1.5 rounded-full bg-white/20 px-1.5 py-0.5 text-[10px] font-extrabold">
                  Full
                </span>
              )}
            </div>
            {kpi.isAttendancePct && (
              <div
                className={`mt-1.5 h-1.5 w-full overflow-hidden rounded-full ${
                  (curStats?.attendancePercentage || 0) >= 100
                    ? 'bg-white/25'
                    : 'bg-green-100 dark:bg-green-950/60'
                }`}
              >
                <div
                  style={{ width: `${Math.min(100, curStats?.attendancePercentage || 0)}%` }}
                  className={`h-full rounded-full transition-[width] duration-500 ${
                    (curStats?.attendancePercentage || 0) >= 100
                      ? 'bg-white'
                      : 'bg-green-600'
                  }`}
                />
              </div>
            )}
          </motion.div>
        ))}
      </div>

      {/* Multi-Chart Responsive Analytics Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-3xl border border-slate-200/80 bg-white p-4 sm:p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <h3 className="mb-3 text-sm sm:text-base font-extrabold text-slate-900 dark:text-white">
            {reportType === 'company'
              ? 'Company-wise Salary Comparison'
              : reportType === 'yearly'
              ? `Yearly Trend (${dateFilter.year})`
              : 'Salary Earned vs Paid vs Pending'}
          </h3>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              {reportType === 'yearly' ? (
                <AreaChart data={curStats?.yearlyOverview || []}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip formatter={(val) => formatCurrency(val)} />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Area type="monotone" dataKey="earned" name="Earned" stroke="#2563EB" fill="#93C5FD" fillOpacity={0.35} />
                  <Area type="monotone" dataKey="paid" name="Paid" stroke="#16A34A" fill="#86EFAC" fillOpacity={0.35} />
                </AreaChart>
              ) : reportType === 'company' ? (
                <BarChart data={companiesComp}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip formatter={(val) => formatCurrency(val)} />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Bar dataKey="earned" name="Earned" fill="#2563EB" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="paid" name="Paid" fill="#16A34A" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="pending" name="Pending" fill="#F97316" radius={[4, 4, 0, 0]} />
                </BarChart>
              ) : (
                <BarChart data={chartEmployees}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip formatter={(val) => formatCurrency(val)} />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Bar dataKey="earned" name="Earned" fill="#2563EB" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="paid" name="Paid" fill="#16A34A" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="pending" name="Pending" fill="#F97316" radius={[4, 4, 0, 0]} />
                </BarChart>
              )}
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-3xl border border-slate-200/80 bg-white p-4 sm:p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h3 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white">
              Attendance Distribution
            </h3>
            <span
              className={`rounded-full px-2.5 py-0.5 text-xs font-extrabold tabular-nums ${
                (curStats?.attendancePercentage || 0) >= 100
                  ? 'bg-green-600 text-white'
                  : 'bg-green-50 text-green-700 dark:bg-green-950/60 dark:text-green-300'
              }`}
            >
              {curStats?.attendancePercentage || 0}%
              {(curStats?.attendancePercentage || 0) >= 100 ? ' Full' : ''}
            </span>
          </div>
          {attendanceDonutData.length === 0 ? (
            <div className="flex h-56 items-center justify-center text-xs font-semibold text-slate-400">
              No attendance marks in selected period.
            </div>
          ) : (
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={attendanceDonutData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={48}
                    outerRadius={82}
                    paddingAngle={3}
                  >
                    {attendanceDonutData.map((_, idx) => (
                      <Cell key={idx} fill={DONUT_COLORS[idx % DONUT_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* Report Output: Mobile Native Cards + Desktop Full Table */}
      <div className="rounded-3xl border border-slate-200/80 bg-white p-4 sm:p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3 dark:border-slate-800">
          <h2 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white">
            {reportPayload.title}
          </h2>
          <div className="flex items-center gap-2">
            <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
              {reportPayload.rows.length} rows
            </span>
            <span
              className={`rounded-full px-3 py-1 text-xs font-extrabold ${
                String(reportPayload.footerTotal).includes('%')
                  ? 'bg-green-50 text-green-700 dark:bg-green-950/60 dark:text-green-300'
                  : 'bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300'
              }`}
            >
              {reportPayload.footerTotal}
            </span>
          </div>
        </div>

        {reportPayload.rows.length === 0 ? (
          <div className="py-10 text-center text-xs font-semibold text-slate-400">
            No matching records for this report filter.
          </div>
        ) : (
          <>
            {/* Mobile Responsive Cards (< sm) */}
            <div className="space-y-2.5 sm:hidden">
              {reportPayload.rows.map((row, idx) => {
                const isEmpClickable =
                  reportType === 'employee' ||
                  reportType === 'salary' ||
                  reportType === 'attendance' ||
                  reportType === 'monthly' ||
                  reportType === 'daily';
                const lastVal = String(row[row.length - 1] ?? '');
                const isPctFull = lastVal === '100%';
                const isPct = lastVal.endsWith('%');
                const isPresent = lastVal === 'Present';

                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      if (reportType === 'daily') {
                        onOpenMarkModal?.(row[0], reportPayload.targetDate);
                      } else if (isEmpClickable) {
                        onOpenProfile?.(row[0]);
                      }
                    }}
                    className="flex w-full items-center justify-between gap-3 rounded-2xl border border-slate-100 bg-slate-50/80 p-3.5 text-left active:scale-[0.985] transition dark:border-slate-800 dark:bg-slate-800/60"
                  >
                    <div className="min-w-0">
                      <div className="truncate text-sm font-extrabold text-slate-900 dark:text-white">
                        {row[1] ? `${row[1]} (${row[0]})` : row[0]}
                      </div>
                      <div className="mt-0.5 truncate text-xs font-medium text-slate-500 dark:text-slate-400">
                        {row.slice(2, -1).join(' • ')}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span
                        className={`text-sm font-extrabold ${
                          isPctFull
                            ? 'rounded-full bg-green-600 px-2 py-0.5 text-xs text-white'
                            : isPct || isPresent
                            ? 'rounded-full bg-green-50 px-2 py-0.5 text-xs text-green-700 dark:bg-green-950/60 dark:text-green-300'
                            : 'text-blue-700 dark:text-blue-400'
                        }`}
                      >
                        {lastVal}
                      </span>
                      <ChevronRight size={15} className="text-slate-400" />
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Desktop & Tablet Table (>= sm) */}
            <div className="hidden sm:block overflow-x-auto">
              <table className="w-full min-w-[680px] text-left text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-slate-100 text-[11px] font-bold uppercase text-slate-400 dark:border-slate-800">
                    {reportPayload.columns.map((c) => (
                      <th key={c} className="py-2.5 px-3 first:pl-0 last:pr-0">
                        {c}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {reportPayload.rows.map((row, idx) => {
                    const isEmpClickable =
                      reportType === 'employee' ||
                      reportType === 'salary' ||
                      reportType === 'attendance' ||
                      reportType === 'monthly' ||
                      reportType === 'daily';

                    return (
                      <tr
                        key={idx}
                        onClick={() => {
                          if (reportType === 'daily') {
                            onOpenMarkModal?.(row[0], reportPayload.targetDate);
                          } else if (isEmpClickable) {
                            onOpenProfile?.(row[0]);
                          }
                        }}
                        className={`${
                          isEmpClickable ? 'cursor-pointer' : ''
                        } hover:bg-slate-50/70 dark:hover:bg-slate-800/40`}
                      >
                        {row.map((cell, cIdx) => {
                          const colLabel = reportPayload.columns[cIdx] || '';
                          const strCell = String(cell ?? '');
                          const isPctCol = colLabel === 'Attendance %';
                          const isPresentCell = colLabel === 'Status' && strCell === 'Present';
                          return (
                            <td
                              key={cIdx}
                              className={`py-3 px-3 first:pl-0 last:pr-0 ${
                                cIdx === 0 || cIdx === row.length - 1
                                  ? 'font-bold text-slate-900 dark:text-white'
                                  : 'font-medium text-slate-700 dark:text-slate-300'
                              }`}
                            >
                              {isPctCol ? (
                                <span
                                  className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-extrabold tabular-nums ${
                                    strCell === '100%'
                                      ? 'bg-green-600 text-white'
                                      : 'bg-green-50 text-green-700 dark:bg-green-950/60 dark:text-green-300'
                                  }`}
                                >
                                  {cell}
                                </span>
                              ) : isPresentCell ? (
                                <span className="inline-flex items-center rounded-full border border-green-200 bg-green-50 px-2.5 py-0.5 text-xs font-extrabold text-green-700 dark:border-green-800 dark:bg-green-950/60 dark:text-green-300">
                                  Present
                                </span>
                              ) : (
                                cell
                              )}
                            </td>
                          );
                        })}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
