import React, { useEffect, useMemo, useState } from 'react';
import {
  FileSpreadsheet,
  FileText,
  Search,
  Share2,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { DateFilterBar } from '../components/DateFilterBar';
import {
  calculateDurationFromDates,
  formatDisplayDate,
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

const REPORT_TYPES = [
  { id: 'daily', label: 'Daily Reports' },
  { id: 'monthly', label: 'Monthly Reports' },
  { id: 'yearly', label: 'Yearly Reports' },
  { id: 'employee', label: 'Employee-wise Reports' },
  { id: 'company', label: 'Company-wise Reports' },
  { id: 'attendance', label: 'Attendance Reports' },
  { id: 'salary', label: 'Salary Reports' },
  { id: 'payment', label: 'Payment Reports' },
  { id: 'history', label: 'Employment History' },
  { id: 'transaction', label: 'Transaction Reports' },
];

export function ReportsView({
  companies,
  currentCompany,
  employees,
  attendanceRecords,
  transactions,
  dateFilter,
  todayDate,
  policy,
  settings,
  initialReportType,
  onChangeFilter,
  onOpenProfile,
  onNotify,
}) {
  const [reportType, setReportType] = useState(initialReportType || 'employee');
  const [query, setQuery] = useState('');
  const [gsBusy, setGsBusy] = useState(false);

  useEffect(() => {
    if (initialReportType) {
      setReportType(initialReportType);
    }
  }, [initialReportType]);

  const companyEmployees = useMemo(() => {
    const q = query.trim().toLowerCase();
    return employees
      .filter((e) => e.companyId === currentCompany?.companyId)
      .filter(
        (e) =>
          !q ||
          e.name.toLowerCase().includes(q) ||
          e.id.toLowerCase().includes(q) ||
          (e.department || '').toLowerCase().includes(q)
      );
  }, [employees, currentCompany, query]);

  const curStats = useMemo(
    () =>
      currentCompany
        ? calculateCompanyDashboardStats({
            company: currentCompany,
            employees,
            attendanceRecords,
            transactions,
            dateFilter,
            policy,
          })
        : null,
    [currentCompany, employees, attendanceRecords, transactions, dateFilter, policy]
  );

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

  const reportPayload = useMemo(() => {
    if (reportType === 'daily') {
      const targetDate = dateFilter.date || todayDate;
      const columns = ['ID', 'Employee', 'Status', 'Units', 'Daily Rate', 'Earned'];
      const rows = companyEmployees.map((emp) => {
        const rec = attendanceRecords.find(
          (r) =>
            r.companyId === currentCompany?.companyId &&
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
        return [
          emp.id,
          emp.name,
          rec ? rec.status : 'Not Marked',
          String(s.totalDayUnits),
          formatCurrency(emp.dailyRate),
          formatCurrency(s.totalEarnedSalary),
        ];
      });
      return {
        title: `Daily Report (${formatDisplayDate(targetDate)})`,
        columns,
        rows,
      };
    }

    if (reportType === 'yearly') {
      const columns = ['Month', 'Earned Salary', 'Paid Salary', 'Pending Salary', 'Expenses'];
      const rows = (curStats?.yearlyOverview || []).map((m) => [
        m.monthKey,
        formatCurrency(m.earned),
        formatCurrency(m.paid),
        formatCurrency(m.pending),
        formatCurrency(m.expense),
      ]);
      return {
        title: `Yearly Report (${dateFilter.year})`,
        columns,
        rows,
      };
    }

    if (reportType === 'company') {
      const columns = [
        'Company',
        'Status',
        'Active Staff',
        'Earned',
        'Paid',
        'Pending',
        'Expenses',
      ];
      const rows = companiesComp.map((c) => [
        c.name,
        c.status,
        String(c.activeEmployees),
        formatCurrency(c.earned),
        formatCurrency(c.paid),
        formatCurrency(c.pending),
        formatCurrency(c.expenses),
      ]);
      return {
        title: `Company-wise Report (${getFilterLabel(dateFilter)})`,
        columns,
        rows,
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
        'Attendance %',
      ];
      const rows = companyEmployees.map((emp) => {
        const s = calculateEmployeeSummaryByFilter(
          emp,
          attendanceRecords,
          transactions,
          dateFilter,
          policy
        );
        return [
          emp.id,
          emp.name,
          String(s.presentDays),
          String(s.halfDays),
          String(s.absentDays),
          String(s.leaveDays),
          `${s.attendancePct}%`,
        ];
      });
      return {
        title: `Attendance Report (${getFilterLabel(dateFilter)})`,
        columns,
        rows,
      };
    }

    if (reportType === 'payment' || reportType === 'transaction') {
      const txs = (curStats?.companyTransactions || []).filter((t) =>
        reportType === 'payment'
          ? t.type === 'Salary Payment' || t.type === 'Advance'
          : true
      );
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
      return {
        title:
          reportType === 'payment'
            ? `Payment Report (${getFilterLabel(dateFilter)})`
            : `Transaction Report (${getFilterLabel(dateFilter)})`,
        columns,
        rows,
      };
    }

    if (reportType === 'history') {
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
      const rows = companies.map((c) => [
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
      };
    }

    // employee, monthly, salary
    const columns = [
      'ID',
      'Employee',
      'Daily Rate',
      'Present/Half/Abs',
      'Earned',
      'Paid + Adv',
      'Pending',
    ];
    const rows = companyEmployees.map((emp) => {
      const s = calculateEmployeeSummaryByFilter(
        emp,
        attendanceRecords,
        transactions,
        dateFilter,
        policy
      );
      return [
        emp.id,
        emp.name,
        formatCurrency(emp.dailyRate),
        `${s.presentDays}P / ${s.halfDays}H / ${s.absentDays}A`,
        formatCurrency(s.totalEarnedSalary),
        formatCurrency(s.alreadyPaidAmount + s.advanceAmount),
        formatCurrency(s.remainingPayableAmount),
      ];
    });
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
    };
  }, [
    reportType,
    companyEmployees,
    companies,
    companiesComp,
    curStats,
    attendanceRecords,
    transactions,
    dateFilter,
    todayDate,
    policy,
    currentCompany,
    empMap,
  ]);

  const handleExportPDF = () => {
    exportProfessionalPDF({
      company: currentCompany,
      reportTitle: reportPayload.title,
      periodLabel: getFilterLabel(dateFilter),
      todayDate,
      dashboardStats: curStats,
      columns: reportPayload.columns,
      rows: reportPayload.rows,
      transactions: curStats?.companyTransactions || [],
      employees,
      filename: `${currentCompany?.name || 'payroll'}_${reportType}_${dateFilter.year}_${
        dateFilter.month
      }.pdf`,
    });
    onNotify(`Downloaded formatted PDF: ${reportPayload.title}`);
  };

  const handleExportCompleteExcel = () => {
    const file = exportCompleteExcelWorkbook({
      companies,
      currentCompany,
      employees,
      attendanceRecords,
      transactions,
      dateFilter,
      policy,
      todayDate,
    });
    onNotify(`Exported 11-worksheet Excel workbook: ${file}`);
  };

  const handleGoogleSheets = async () => {
    setGsBusy(true);
    try {
      const res = await exportToGoogleSheetsAPI({
        accessToken: settings?.googleAccessToken,
        params: {
          companies,
          currentCompany,
          employees,
          attendanceRecords,
          transactions,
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
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Advanced Reports &amp; Exports
          </h1>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            10 report modules • Professional PDF • 11-Sheet Excel • Google Sheets
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleExportPDF}
            className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-bold text-red-700 hover:bg-red-100"
          >
            <FileText size={15} />
            Export PDF
          </button>
          <button
            type="button"
            onClick={handleExportCompleteExcel}
            className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-bold text-emerald-700 hover:bg-emerald-100"
          >
            <FileSpreadsheet size={15} />
            Excel (11 Sheets)
          </button>
          <button
            type="button"
            disabled={gsBusy}
            onClick={handleGoogleSheets}
            className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-blue-500 to-indigo-600 px-3.5 py-2 text-xs font-bold text-white shadow-sm disabled:opacity-60"
          >
            <Share2 size={15} />
            {gsBusy ? 'Exporting...' : 'Google Sheets'}
          </button>
        </div>
      </div>

      {/* 10 Report Type Tabs */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
        {REPORT_TYPES.map((rt) => (
          <button
            key={rt.id}
            type="button"
            onClick={() => setReportType(rt.id)}
            className={`rounded-xl px-3 py-2 text-xs font-bold transition ${
              reportType === rt.id
                ? 'bg-gradient-to-r from-blue-500 to-indigo-600 text-white shadow-sm'
                : 'border border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
            }`}
          >
            {rt.label}
          </button>
        ))}
      </div>

      <DateFilterBar dateFilter={dateFilter} onChangeFilter={onChangeFilter} />

      {/* Recharts Visual Preview */}
      <div className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white">
            Analytics Preview — {compMap.get(currentCompany?.companyId) || 'Workspace'}
          </h3>
          <div className="flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-1.5 dark:border-slate-700 dark:bg-slate-800">
            <Search size={14} className="text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter employee..."
              className="w-36 bg-transparent text-xs font-medium dark:text-white focus:outline-none"
            />
          </div>
        </div>
        <div className="h-56 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={curStats?.employeeCharts || []}>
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

      {/* Report Data Table */}
      <div className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-3 flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
          <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
            {reportPayload.title}
          </h2>
          <span className="text-xs font-bold text-slate-500">
            {reportPayload.rows.length} rows
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-xs sm:text-sm">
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
              {reportPayload.rows.map((row, idx) => (
                <tr
                  key={idx}
                  onClick={() => {
                    if (reportType === 'employee' || reportType === 'salary' || reportType === 'attendance') {
                      onOpenProfile(row[0]);
                    }
                  }}
                  className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                >
                  {row.map((cell, cIdx) => (
                    <td
                      key={cIdx}
                      className={`py-3 px-3 first:pl-0 last:pr-0 ${
                        cIdx === 0 || cIdx === row.length - 1
                          ? 'font-bold text-slate-900 dark:text-white'
                          : 'font-medium text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      {cell}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
