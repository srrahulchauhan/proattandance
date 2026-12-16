import React, { useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  FileSpreadsheet,
  FileText,
  Search,
} from 'lucide-react';
import { formatDisplayDate, formatMonthLabel, shiftMonth } from '../utils/dateUtils';
import { exportReportToExcel, exportReportToPDF } from '../utils/exportReports';
import {
  calculateAttendanceRecord,
  calculateEmployeeMonthlySummary,
  formatCurrency,
} from '../utils/salaryCalculations';

const REPORT_TYPES = [
  { id: 'daily', label: 'Daily Salary Report' },
  { id: 'employee', label: 'Employee-wise Salary' },
  { id: 'company', label: 'Company-wise Salary' },
  { id: 'monthly', label: 'Monthly Payroll' },
  { id: 'pending', label: 'Pending Salary' },
  { id: 'paid', label: 'Paid Salary' },
];

export function ReportsView({
  employees,
  attendanceRecords,
  payments,
  monthKey,
  onChangeMonth,
  todayDate,
  policy,
  onNotify,
}) {
  const [reportType, setReportType] = useState('employee');
  const [selectedDate, setSelectedDate] = useState(todayDate);
  const [companyFilter, setCompanyFilter] = useState('All');
  const [query, setQuery] = useState('');

  const companies = useMemo(
    () => ['All', ...Array.from(new Set(employees.map((e) => e.company).filter(Boolean)))],
    [employees]
  );

  const filteredEmployees = useMemo(() => {
    const q = query.trim().toLowerCase();
    return employees.filter((emp) => {
      const matchCo = companyFilter === 'All' || emp.company === companyFilter;
      const matchQ =
        !q ||
        emp.name.toLowerCase().includes(q) ||
        emp.id.toLowerCase().includes(q) ||
        emp.company.toLowerCase().includes(q);
      return matchCo && matchQ;
    });
  }, [employees, companyFilter, query]);

  const employeeSummaries = useMemo(() => {
    return filteredEmployees.map((emp) => ({
      employee: emp,
      summary: calculateEmployeeMonthlySummary(
        emp,
        attendanceRecords,
        payments,
        monthKey,
        policy
      ),
    }));
  }, [filteredEmployees, attendanceRecords, payments, monthKey, policy]);

  const reportData = useMemo(() => {
    if (reportType === 'daily') {
      const columns = [
        'Employee ID',
        'Employee Name',
        'Company',
        'Status',
        'Units',
        'Daily Rate',
        'Earned Amount',
      ];
      const rows = filteredEmployees.map((emp) => {
        const rec = attendanceRecords.find(
          (r) => r.employeeId === emp.id && r.date === selectedDate
        );
        const calc = rec ? calculateAttendanceRecord(rec, emp, policy) : null;
        return [
          emp.id,
          emp.name,
          emp.company,
          calc ? calc.status : 'Not Marked',
          calc ? `${calc.dayUnits}` : '0',
          formatCurrency(calc ? calc.appliedRate : emp.dailyRate),
          formatCurrency(calc ? calc.earnedAmount : 0),
        ];
      });
      const total = filteredEmployees.reduce((sum, emp) => {
        const rec = attendanceRecords.find(
          (r) => r.employeeId === emp.id && r.date === selectedDate
        );
        return sum + (rec ? calculateAttendanceRecord(rec, emp, policy).earnedAmount : 0);
      }, 0);
      return {
        title: `Daily Salary Report (${formatDisplayDate(selectedDate)})`,
        columns,
        rows,
        summaryLines: [`Total Daily Payroll: ${formatCurrency(total)}`],
        totalAmount: total,
      };
    }

    if (reportType === 'company') {
      const map = new Map();
      for (const { employee, summary } of employeeSummaries) {
        const key = employee.company || 'Unassigned';
        const cur = map.get(key) || {
          company: key,
          count: 0,
          expected: 0,
          earned: 0,
          paid: 0,
          pending: 0,
        };
        cur.count += 1;
        cur.expected += summary.expectedMonthlySalary;
        cur.earned += summary.totalEarnedSalary;
        cur.paid += summary.alreadyPaidAmount + summary.advanceAmount;
        cur.pending += summary.remainingPayableAmount;
        map.set(key, cur);
      }
      const list = Array.from(map.values());
      const columns = [
        'Company',
        'Employees',
        'Expected Payroll',
        'Earned Salary',
        'Paid + Advance',
        'Pending Salary',
      ];
      const rows = list.map((c) => [
        c.company,
        String(c.count),
        formatCurrency(c.expected),
        formatCurrency(c.earned),
        formatCurrency(c.paid),
        formatCurrency(c.pending),
      ]);
      const totalEarned = list.reduce((s, c) => s + c.earned, 0);
      return {
        title: `Company-wise Salary Report (${formatMonthLabel(monthKey)})`,
        columns,
        rows,
        summaryLines: [`Total Earned Across Companies: ${formatCurrency(totalEarned)}`],
        totalAmount: totalEarned,
      };
    }

    if (reportType === 'pending') {
      const pendingList = employeeSummaries.filter(
        ({ summary }) => summary.remainingPayableAmount > 0
      );
      const columns = [
        'ID',
        'Name',
        'Company',
        'Earned Salary',
        'Paid + Advance',
        'Remaining Payable',
      ];
      const rows = pendingList.map(({ employee, summary }) => [
        employee.id,
        employee.name,
        employee.company,
        formatCurrency(summary.totalEarnedSalary),
        formatCurrency(summary.alreadyPaidAmount + summary.advanceAmount),
        formatCurrency(summary.remainingPayableAmount),
      ]);
      const totalPending = pendingList.reduce(
        (s, x) => s + x.summary.remainingPayableAmount,
        0
      );
      return {
        title: `Pending Salary Report (${formatMonthLabel(monthKey)})`,
        columns,
        rows,
        summaryLines: [`Total Pending Payable: ${formatCurrency(totalPending)}`],
        totalAmount: totalPending,
      };
    }

    if (reportType === 'paid') {
      const paidList = employeeSummaries.filter(
        ({ summary }) => summary.alreadyPaidAmount + summary.advanceAmount > 0
      );
      const columns = [
        'ID',
        'Name',
        'Company',
        'Already Paid',
        'Advance Given',
        'Total Settled',
      ];
      const rows = paidList.map(({ employee, summary }) => [
        employee.id,
        employee.name,
        employee.company,
        formatCurrency(summary.alreadyPaidAmount),
        formatCurrency(summary.advanceAmount),
        formatCurrency(summary.alreadyPaidAmount + summary.advanceAmount),
      ]);
      const totalPaid = paidList.reduce(
        (s, x) => s + x.summary.alreadyPaidAmount + x.summary.advanceAmount,
        0
      );
      return {
        title: `Paid Salary Report (${formatMonthLabel(monthKey)})`,
        columns,
        rows,
        summaryLines: [`Total Paid + Advances: ${formatCurrency(totalPaid)}`],
        totalAmount: totalPaid,
      };
    }

    // Default: 'employee' or 'monthly'
    const columns = [
      'ID',
      'Employee',
      'Daily Rate',
      'Present / Half / Abs',
      'Earned Salary',
      'Paid + Adv',
      'Remaining',
    ];
    const rows = employeeSummaries.map(({ employee, summary }) => [
      employee.id,
      employee.name,
      formatCurrency(employee.dailyRate),
      `${summary.presentDays}P / ${summary.halfDays}H / ${summary.absentDays}A`,
      formatCurrency(summary.totalEarnedSalary),
      formatCurrency(summary.alreadyPaidAmount + summary.advanceAmount),
      formatCurrency(summary.remainingPayableAmount),
    ]);
    const totalEarned = employeeSummaries.reduce(
      (s, x) => s + x.summary.totalEarnedSalary,
      0
    );
    const totalPending = employeeSummaries.reduce(
      (s, x) => s + x.summary.remainingPayableAmount,
      0
    );
    return {
      title:
        reportType === 'monthly'
          ? `Monthly Payroll Report (${formatMonthLabel(monthKey)})`
          : `Employee-wise Salary Report (${formatMonthLabel(monthKey)})`,
      columns,
      rows,
      summaryLines: [
        `Total Earned: ${formatCurrency(totalEarned)} | Total Pending: ${formatCurrency(
          totalPending
        )}`,
      ],
      totalAmount: totalEarned,
    };
  }, [
    reportType,
    filteredEmployees,
    employeeSummaries,
    attendanceRecords,
    selectedDate,
    monthKey,
    policy,
  ]);

  const handleExportPDF = () => {
    exportReportToPDF({
      title: reportData.title,
      subtitle: `Attendance Pro • Generated ${formatDisplayDate(todayDate)}`,
      columns: reportData.columns,
      rows: reportData.rows,
      summaryLines: reportData.summaryLines,
      filename: `${reportType}_salary_report_${monthKey}.pdf`,
    });
    onNotify(`Downloaded PDF: ${reportData.title}`);
  };

  const handleExportExcel = () => {
    exportReportToExcel({
      sheetName: reportType,
      columns: reportData.columns,
      rows: reportData.rows,
      filename: `${reportType}_salary_report_${monthKey}.xlsx`,
    });
    onNotify(`Downloaded Excel: ${reportData.title}`);
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900">
            Payroll Filters & Reports
          </h1>
          <p className="text-xs sm:text-sm font-medium text-slate-500">
            Generate live daily, employee, company, paid &amp; pending reports and export
            to PDF or Excel
          </p>
        </div>

        <div className="flex items-center gap-2">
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
            onClick={handleExportExcel}
            className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-bold text-emerald-700 hover:bg-emerald-100"
          >
            <FileSpreadsheet size={15} />
            Export Excel
          </button>
        </div>
      </div>

      {/* Report Mode Pills */}
      <div className="flex flex-wrap gap-2">
        {REPORT_TYPES.map((rt) => (
          <button
            key={rt.id}
            type="button"
            onClick={() => setReportType(rt.id)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
              reportType === rt.id
                ? 'bg-blue-600 text-white shadow-sm shadow-blue-600/25'
                : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
            }`}
          >
            {rt.label}
          </button>
        ))}
      </div>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-xs">
        <div className="flex flex-wrap items-center gap-2.5">
          {reportType === 'daily' ? (
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="rounded-xl border border-slate-200 px-3 py-2 text-xs sm:text-sm font-bold text-slate-800 focus:border-blue-500 focus:outline-none"
            />
          ) : (
            <div className="flex items-center gap-1 rounded-xl border border-slate-200 px-2 py-1">
              <button
                type="button"
                onClick={() => onChangeMonth(shiftMonth(monthKey, -1))}
                className="rounded-lg p-1 hover:bg-slate-100"
              >
                <ChevronLeft size={16} />
              </button>
              <span className="px-2 text-xs font-bold text-slate-800">
                {formatMonthLabel(monthKey)}
              </span>
              <button
                type="button"
                onClick={() => onChangeMonth(shiftMonth(monthKey, 1))}
                className="rounded-lg p-1 hover:bg-slate-100"
              >
                <ChevronRight size={16} />
              </button>
            </div>
          )}

          <select
            value={companyFilter}
            onChange={(e) => setCompanyFilter(e.target.value)}
            className="rounded-xl border border-slate-200 px-3 py-2 text-xs sm:text-sm font-semibold text-slate-700 focus:border-blue-500 focus:outline-none"
          >
            {companies.map((c) => (
              <option key={c} value={c}>
                {c === 'All' ? 'All Companies' : c}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 w-full sm:w-64">
          <Search size={15} className="text-slate-400 shrink-0" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter by employee or company..."
            className="w-full bg-transparent text-xs sm:text-sm font-medium focus:outline-none"
          />
        </div>
      </div>

      {/* Report Table */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-4 sm:p-5 shadow-xs">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-extrabold text-slate-900">{reportData.title}</h2>
          <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-extrabold text-blue-700">
            Total: {formatCurrency(reportData.totalAmount)}
          </span>
        </div>

        <div className="overflow-x-auto">
          {reportData.rows.length === 0 ? (
            <div className="py-8 text-center text-xs font-semibold text-slate-400">
              No matching records for this report.
            </div>
          ) : (
            <table className="w-full min-w-[640px] text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-[11px] font-bold uppercase text-slate-400">
                  {reportData.columns.map((col) => (
                    <th key={col} className="py-2.5 px-3 first:pl-0 last:pr-0">
                      {col}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {reportData.rows.map((row, rIdx) => (
                  <tr key={rIdx} className="hover:bg-slate-50/70">
                    {row.map((cell, cIdx) => (
                      <td
                        key={cIdx}
                        className={`py-3 px-3 first:pl-0 last:pr-0 ${
                          cIdx === 0 || cIdx === row.length - 1
                            ? 'font-bold text-slate-900'
                            : 'font-medium text-slate-700'
                        }`}
                      >
                        {cell}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
