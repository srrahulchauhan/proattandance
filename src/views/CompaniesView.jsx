import React, { useMemo, useState } from 'react';
import {
  Building2,
  CheckCircle2,
  Download,
  Edit3,
  FileText,
  LogOut,
  MapPin,
  Plus,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import { CompanyLogo } from '../components/CompanySwitcher';
import { DateFilterBar } from '../components/DateFilterBar';
import {
  calculateDurationFromDates,
  formatDisplayDate,
  getFilterLabel,
  getTodayISO,
} from '../utils/dateUtils';
import {
  calculateCompanyDashboardStats,
  formatCurrency,
} from '../utils/salaryCalculations';

export function CompaniesView({
  companies,
  currentCompany,
  employees,
  attendanceRecords,
  transactions,
  dateFilter,
  policy,
  onChangeFilter,
  onSelectCompany,
  onOpenAddCompany,
  onOpenEditCompany,
  onLeaveCompany,
  onReactivateCompany,
  onDeleteCompany,
}) {
  const [leaveTarget, setLeaveTarget] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [leavingDate, setLeavingDate] = useState(getTodayISO());
  const [statusFilter, setStatusFilter] = useState('All');

  const filteredCompanies = useMemo(
    () =>
      companies.filter(
        (c) => statusFilter === 'All' || c.status === statusFilter
      ),
    [companies, statusFilter]
  );

  const companyStats = useMemo(() => {
    if (!currentCompany) return null;
    return calculateCompanyDashboardStats({
      company: currentCompany,
      employees,
      attendanceRecords,
      transactions,
      dateFilter,
      policy,
    });
  }, [currentCompany, employees, attendanceRecords, transactions, dateFilter, policy]);

  const today = getTodayISO();

  const downloadFile = (fileObj) => {
    if (!fileObj?.dataUrl) return;
    const link = document.createElement('a');
    link.href = fileObj.dataUrl;
    link.download = fileObj.name || 'document';
    link.click();
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Companies &amp; Independent Dashboards
          </h1>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Manage active/previous companies, offer letters, documents &amp; company-wise
            payrolls
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenAddCompany}
          className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-blue-500 to-indigo-600 px-4 py-2.5 text-xs sm:text-sm font-bold text-white shadow-md shadow-blue-600/25"
        >
          <Plus size={16} />
          Add New Company
        </button>
      </div>

      {/* Filter Pills */}
      <div className="flex flex-wrap gap-2">
        {['All', 'Active', 'Inactive'].map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => setStatusFilter(st)}
            className={`rounded-full px-4 py-1.5 text-xs font-bold transition ${
              statusFilter === st
                ? 'bg-blue-600 text-white shadow-sm'
                : 'border border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
            }`}
          >
            {st} ({st === 'All' ? companies.length : companies.filter((c) => c.status === st).length})
          </button>
        ))}
      </div>

      {/* Company Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {filteredCompanies.map((comp) => {
          const isCurrent = comp.companyId === currentCompany?.companyId;
          const duration = calculateDurationFromDates(
            comp.joiningDate,
            comp.status === 'Inactive' ? comp.leavingDate || today : today
          );

          return (
            <div
              key={comp.companyId}
              onClick={() => onSelectCompany(comp.companyId)}
              className={`cursor-pointer rounded-3xl border p-5 transition-all hover:shadow-md ${
                isCurrent
                  ? 'border-blue-500 bg-blue-50/40 ring-2 ring-blue-500/20 dark:border-blue-500 dark:bg-blue-950/20'
                  : 'border-slate-200/80 bg-white dark:border-slate-800 dark:bg-slate-900'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                  <CompanyLogo company={comp} size={46} />
                  <div className="min-w-0">
                    <div className="truncate text-base font-extrabold text-slate-900 dark:text-white">
                      {comp.name}
                    </div>
                    <div className="truncate text-xs font-semibold text-slate-500 dark:text-slate-400">
                      {comp.designation || 'Role'} • {comp.employmentType}
                    </div>
                  </div>
                </div>
                <span
                  className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10.5px] font-extrabold ${
                    comp.status === 'Active'
                      ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                      : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                  }`}
                >
                  {comp.status}
                </span>
              </div>

              <div className="mt-3 space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
                {comp.location && (
                  <div className="flex items-center gap-1.5">
                    <MapPin size={13} className="text-slate-400" />
                    <span>{comp.location}</span>
                  </div>
                )}
                <div className="flex items-center justify-between">
                  <span>Joining: {formatDisplayDate(comp.joiningDate)}</span>
                  <span>
                    {comp.status === 'Inactive' && comp.leavingDate
                      ? `Left: ${formatDisplayDate(comp.leavingDate)}`
                      : 'Currently Working'}
                  </span>
                </div>
                <div className="font-bold text-blue-600 dark:text-blue-400">
                  Duration: {duration.formatted}
                </div>
              </div>

              <div className="mt-3 grid grid-cols-2 gap-2 rounded-2xl bg-slate-50 p-3 text-center dark:bg-slate-800/70">
                <div>
                  <div className="text-[10.5px] font-semibold text-slate-500">Monthly Salary</div>
                  <div className="text-sm font-extrabold text-slate-900 dark:text-white">
                    {formatCurrency(comp.monthlySalary)}
                  </div>
                </div>
                <div>
                  <div className="text-[10.5px] font-semibold text-slate-500">Offer Letter</div>
                  <div className="text-sm font-extrabold text-emerald-600">
                    {comp.offerLetterReceived || 'No'}
                  </div>
                </div>
              </div>

              <div
                className="mt-3.5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 dark:border-slate-800"
                onClick={(e) => e.stopPropagation()}
              >
                <button
                  type="button"
                  onClick={() => onSelectCompany(comp.companyId)}
                  className={`rounded-xl px-3 py-1.5 text-xs font-bold ${
                    isCurrent
                      ? 'bg-blue-600 text-white'
                      : 'bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300'
                  }`}
                >
                  {isCurrent ? 'Selected Workspace' : 'Switch Here'}
                </button>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => onOpenEditCompany(comp)}
                    className="rounded-xl border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300"
                    title="Edit Company"
                  >
                    <Edit3 size={14} />
                  </button>
                  {comp.status === 'Active' ? (
                    <button
                      type="button"
                      onClick={() => {
                        setLeaveTarget(comp);
                        setLeavingDate(today);
                      }}
                      className="inline-flex items-center gap-1 rounded-xl border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-xs font-bold text-amber-800"
                      title="Mark Leaving Date & Deactivate"
                    >
                      <LogOut size={13} />
                      Leave
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onReactivateCompany(comp.companyId)}
                      className="inline-flex items-center gap-1 rounded-xl border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-xs font-bold text-emerald-700"
                      title="Reactivate Company"
                    >
                      <RefreshCw size={13} />
                      Reactivate
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(comp)}
                    className="rounded-xl border border-red-200 bg-red-50/70 p-2 text-red-600 hover:bg-red-100 dark:border-red-900 dark:bg-red-950/40"
                    title="Delete Company"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Module 9: Independent Company-wise Dashboard */}
      {currentCompany && companyStats && (
        <div className="rounded-3xl border border-slate-200/80 bg-white p-5 sm:p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900 space-y-5">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-100 pb-4 dark:border-slate-800">
            <div className="flex items-center gap-3.5">
              <CompanyLogo company={currentCompany} size={52} />
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white">
                    {currentCompany.name} — Company Dashboard
                  </h2>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                      currentCompany.status === 'Active'
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {currentCompany.status}
                  </span>
                </div>
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  {currentCompany.department} • {currentCompany.designation} • Joined{' '}
                  {formatDisplayDate(currentCompany.joiningDate)}
                  {currentCompany.status === 'Inactive' && currentCompany.leavingDate
                    ? ` • Left ${formatDisplayDate(currentCompany.leavingDate)}`
                    : ''}
                  {' • '}
                  Duration:{' '}
                  {
                    calculateDurationFromDates(
                      currentCompany.joiningDate,
                      currentCompany.status === 'Inactive'
                        ? currentCompany.leavingDate || today
                        : today
                    ).formatted
                  }
                </p>
              </div>
            </div>

            <div className="text-xs font-bold text-blue-600 dark:text-blue-400">
              Period: {getFilterLabel(dateFilter)}
            </div>
          </div>

          <DateFilterBar dateFilter={dateFilter} onChangeFilter={onChangeFilter} />

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {[
              { label: 'Company Monthly Salary', val: formatCurrency(currentCompany.monthlySalary) },
              { label: 'Company Daily Salary', val: formatCurrency(currentCompany.dailySalary) },
              {
                label: 'Total Attendance',
                val: `${companyStats.totalPresentDays + companyStats.halfDayAttendance + companyStats.totalAbsentDays} marks`,
              },
              {
                label: 'Present / Half / Abs',
                val: `${companyStats.totalPresentDays}P / ${companyStats.halfDayAttendance}H / ${companyStats.totalAbsentDays}A`,
              },
              { label: 'Attendance %', val: `${companyStats.attendancePercentage}%` },
              { label: 'Total Salary Earned', val: formatCurrency(companyStats.totalSalaryEarned) },
              { label: 'Total Salary Received', val: formatCurrency(companyStats.totalSalaryPaid) },
              { label: 'Pending Salary', val: formatCurrency(companyStats.pendingSalary) },
            ].map((m) => (
              <div
                key={m.label}
                className="rounded-2xl border border-slate-100 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-800/60"
              >
                <div className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                  {m.label}
                </div>
                <div className="mt-1 text-base font-extrabold text-slate-900 dark:text-white">
                  {m.val}
                </div>
              </div>
            ))}
          </div>

          {/* Documents & Offer Letter */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
            {[
              { label: 'Offer Letter', file: currentCompany.offerLetterFile, status: currentCompany.offerLetterReceived },
              { label: 'Appointment Letter', file: currentCompany.documents?.appointmentLetter },
              { label: 'Relieving Letter', file: currentCompany.documents?.relievingLetter },
              { label: 'Experience Letter', file: currentCompany.documents?.experienceLetter },
              { label: 'Other Documents', file: currentCompany.documents?.otherDocuments },
            ].map((d) => (
              <div
                key={d.label}
                className="flex items-center justify-between rounded-2xl border border-slate-200/80 p-3 text-xs dark:border-slate-700"
              >
                <div className="min-w-0">
                  <div className="font-bold text-slate-800 dark:text-white">{d.label}</div>
                  <div className="truncate text-[11px] text-slate-500">
                    {d.file?.name || (d.status ? `Received: ${d.status}` : 'Not uploaded')}
                  </div>
                </div>
                {d.file ? (
                  <button
                    type="button"
                    onClick={() => downloadFile(d.file)}
                    className="rounded-lg bg-blue-50 p-1.5 text-blue-600"
                    title="Download Document"
                  >
                    <Download size={14} />
                  </button>
                ) : (
                  <FileText size={14} className="text-slate-300" />
                )}
              </div>
            ))}
          </div>

          {/* Company Payment History */}
          <div>
            <h3 className="mb-2.5 text-sm font-extrabold text-slate-900 dark:text-white">
              Company Payment History ({companyStats.companyTransactions.length})
            </h3>
            {companyStats.companyTransactions.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-200 p-4 text-center text-xs text-slate-400">
                No payment transactions in selected period.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {companyStats.companyTransactions.slice(0, 6).map((tx) => (
                  <div
                    key={tx.transactionId}
                    className="flex items-center justify-between rounded-2xl border border-slate-100 bg-slate-50/70 px-3.5 py-2.5 dark:border-slate-800 dark:bg-slate-800/60"
                  >
                    <div>
                      <div className="text-xs font-extrabold text-slate-900 dark:text-white">
                        {tx.type} • {tx.transactionNumber}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {formatDisplayDate(tx.date)} • {tx.paymentMethod}
                      </div>
                    </div>
                    <span className="text-sm font-extrabold text-emerald-600">
                      {formatCurrency(tx.amount)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Leave Company Modal */}
      {leaveTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs"
          onClick={() => setLeaveTarget(null)}
        >
          <div
            className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-2xl dark:bg-slate-900"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-2 text-base font-extrabold text-slate-900 dark:text-white">
              <Building2 size={18} className="text-amber-500" />
              <span>Leave {leaveTarget.name}</span>
            </div>
            <p className="mt-1 text-xs text-slate-500">
              Leaving sets status to Inactive while preserving all attendance, salary &amp;
              payment records.
            </p>
            <div className="mt-4">
              <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
                Leaving Date *
              </label>
              <input
                type="date"
                value={leavingDate}
                onChange={(e) => setLeavingDate(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setLeaveTarget(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  onLeaveCompany(leaveTarget.companyId, leavingDate);
                  setLeaveTarget(null);
                }}
                className="inline-flex items-center gap-1 rounded-xl bg-amber-500 px-4 py-2 text-xs font-bold text-white hover:bg-amber-600"
              >
                <CheckCircle2 size={14} />
                Confirm Leaving
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Company Confirmation Modal */}
      {deleteTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs"
          onClick={() => setDeleteTarget(null)}
        >
          <div
            className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-2xl dark:bg-slate-900"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-2 text-base font-extrabold text-slate-900 dark:text-white">
              <Trash2 size={18} className="text-red-600" />
              <span>Delete {deleteTarget.name}?</span>
            </div>
            <p className="mt-1.5 text-xs text-slate-500">
              This permanently removes <strong>{deleteTarget.name}</strong> (
              {deleteTarget.companyId}) along with its employees, attendance records,
              and transactions.
            </p>
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 dark:border-slate-700 dark:text-slate-300"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  onDeleteCompany(deleteTarget.companyId);
                  setDeleteTarget(null);
                }}
                className="rounded-xl bg-red-600 px-4 py-2 text-xs font-bold text-white hover:bg-red-700"
              >
                Delete Permanently
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
