import React, { useEffect, useMemo, useState } from 'react';
import {
  Building2,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  FileSpreadsheet,
  FileText,
  Search,
  Users,
  Wallet,
} from 'lucide-react';
import { formatDisplayDate, formatMonthLabel, shiftMonth } from '../utils/dateUtils';
import { exportReportToExcel, exportReportToPDF } from '../utils/exportReports';
import {
  calculateAttendanceRecord,
  calculateEmployeeMonthlySummary,
  formatCurrency,
} from '../utils/salaryCalculations';

const REPORT_TYPES = [
  { id: 'daily', label: 'Daily Salary', icon: Calendar },
  { id: 'employee', label: 'Employee-wise', icon: Users },
  { id: 'company', label: 'Company-wise', icon: Building2 },
  { id: 'monthly', label: 'Monthly Payroll', icon: Wallet },
  { id: 'pending', label: 'Pending Salary', icon: Clock },
  { id: 'paid', label: 'Paid Salary', icon: CheckCircle2 },
];

export function ReportsView({
  employees,
  attendanceRecords,
  payments,
  monthKey,
  onChangeMonth,
  todayDate,
  policy,
  initialReportType,
  onOpenProfile,
  onOpenMarkModal,
  onNotify,
}) {
  const [reportType, setReportType] = useState(initialReportType || 'employee');
  const [selectedDate, setSelectedDate] = useState(todayDate);
  const [companyFilter, setCompanyFilter] = useState('All');
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (initialReportType) {
      setReportType(initialReportType);
    }
  }, [initialReportType]);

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
    <div className="space-y-4">
      {/* Desktop Title + Full-Width Mobile / Right-Aligned Desktop Export Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <h1 className="hidden lg:block text-2xl font-extrabold tracking-tight text-slate-900">
          Reports
        </h1>

        <div className="grid grid-cols-2 lg:flex items-center gap-2.5">
          <button
            type="button"
            onClick={handleExportPDF}
            className="inline-flex items-center justify-center gap-2 rounded-2xl border border-red-200/80 bg-red-50 px-4 py-2.5 text-xs sm:text-sm font-bold text-red-700 shadow-2xs hover:bg-red-100 active:scale-[0.98] transition"
          >
            <FileText size={16} />
            <span>Export PDF</span>
          </button>
          <button
            type="button"
            onClick={handleExportExcel}
            className="inline-flex items-center justify-center gap-2 rounded-2xl border border-emerald-200/80 bg-emerald-50 px-4 py-2.5 text-xs sm:text-sm font-bold text-emerald-700 shadow-2xs hover:bg-emerald-100 active:scale-[0.98] transition"
          >
            <FileSpreadsheet size={16} />
            <span>Export Excel</span>
          </button>
        </div>
      </div>

      {/* Balanced Report Mode Grid (2-col mobile, 3-col tablet, flex desktop) */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:flex lg:flex-wrap gap-2">
        {REPORT_TYPES.map((rt) => {
          const Icon = rt.icon;
          const active = reportType === rt.id;
          return (
            <button
              key={rt.id}
              type="button"
              onClick={() => setReportType(rt.id)}
              className={`flex items-center justify-center lg:justify-start gap-2 rounded-2xl px-3 py-2.5 text-xs font-bold transition active:scale-[0.97] ${
                active
                  ? 'bg-gradient-to-r from-blue-500 to-blue-700 text-white shadow-md shadow-blue-600/25'
                  : 'border border-slate-200/90 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              <Icon size={14} className={active ? 'text-white' : 'text-blue-600'} />
              <span className="truncate">{rt.label}</span>
            </button>
          );
        })}
      </div>

      {/* Aligned Filter Card */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-xs space-y-2.5 lg:space-y-0 lg:flex lg:items-center lg:justify-between lg:gap-3">
        <div className="grid grid-cols-2 lg:flex items-center gap-2.5">
          {reportType === 'daily' ? (
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3 py-2 text-xs sm:text-sm font-bold text-slate-800 focus:border-blue-500 focus:bg-white focus:outline-none"
            />
          ) : (
            <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50/60 px-2 py-1.5">
              <button
                type="button"
                onClick={() => onChangeMonth(shiftMonth(monthKey, -1))}
                className="rounded-lg p-1 text-slate-600 hover:bg-white active:scale-95"
              >
                <ChevronLeft size={16} />
              </button>
              <span className="truncate px-1 text-xs font-bold text-slate-800">
                {formatMonthLabel(monthKey)}
              </span>
              <button
                type="button"
                onClick={() => onChangeMonth(shiftMonth(monthKey, 1))}
                className="rounded-lg p-1 text-slate-600 hover:bg-white active:scale-95"
              >
                <ChevronRight size={16} />
              </button>
            </div>
          )}

          <select
            value={companyFilter}
            onChange={(e) => setCompanyFilter(e.target.value)}
            className="w-full lg:w-auto rounded-xl border border-slate-200 bg-slate-50/60 px-3 py-2 text-xs sm:text-sm font-semibold text-slate-700 focus:border-blue-500 focus:bg-white focus:outline-none"
          >
            {companies.map((c) => (
              <option key={c} value={c}>
                {c === 'All' ? 'All Companies' : c}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50/60 px-3 py-2 w-full lg:w-64 focus-within:border-blue-500 focus-within:bg-white">
          <Search size={15} className="text-slate-400 shrink-0" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search employee or company..."
            className="w-full bg-transparent text-xs sm:text-sm font-medium focus:outline-none"
          />
        </div>
      </div>

      {/* Report Card */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-4 sm:p-5 shadow-xs">
        <div className="mb-3 flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <h2 className="truncate text-sm sm:text-base font-extrabold text-slate-900">
            {reportData.title}
          </h2>
          <span className="shrink-0 rounded-full bg-blue-50 px-3 py-1 text-xs font-extrabold text-blue-700">
            {formatCurrency(reportData.totalAmount)}
          </span>
        </div>

        {reportData.rows.length === 0 ? (
          <div className="py-8 text-center text-xs font-semibold text-slate-400">
            No matching records for this report.
          </div>
        ) : (
          <>
            {/* Mobile Native Clickable Report Cards */}
            <div className="space-y-2.5 sm:hidden">
              {reportData.rows.map((row, rIdx) => {
                const isCompanyReport = reportType === 'company';
                const empId = !isCompanyReport ? row[0] : null;
                return (
                  <button
                    key={rIdx}
                    type="button"
                    onClick={() => {
                      if (reportType === 'daily' && empId) {
                        onOpenMarkModal?.(empId, selectedDate);
                      } else if (empId) {
                        onOpenProfile?.(empId);
                      } else if (isCompanyReport) {
                        setCompanyFilter(row[0]);
                        setReportType('employee');
                      }
                    }}
                    className="flex w-full items-center justify-between gap-3 rounded-2xl border border-slate-100 bg-slate-50/80 p-3.5 text-left active:scale-[0.985] transition"
                  >
                    <div className="min-w-0">
                      <div className="truncate text-sm font-extrabold text-slate-900">
                        {isCompanyReport ? row[0] : `${row[1]} (${row[0]})`}
                      </div>
                      <div className="mt-0.5 truncate text-xs font-medium text-slate-500">
                        {row.slice(2, -1).join(' • ')}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="text-sm font-extrabold text-blue-700">
                        {row[row.length - 1]}
                      </span>
                      <ChevronRight size={16} className="text-slate-400" />
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Desktop Table */}
            <div className="hidden sm:block overflow-x-auto">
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
                  {reportData.rows.map((row, rIdx) => {
                    const isCompanyReport = reportType === 'company';
                    const empId = !isCompanyReport ? row[0] : null;
                    return (
                      <tr
                        key={rIdx}
                        onClick={() => {
                          if (reportType === 'daily' && empId) {
                            onOpenMarkModal?.(empId, selectedDate);
                          } else if (empId) {
                            onOpenProfile?.(empId);
                          } else if (isCompanyReport) {
                            setCompanyFilter(row[0]);
                            setReportType('employee');
                          }
                        }}
                        className="cursor-pointer hover:bg-slate-50/70"
                      >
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
