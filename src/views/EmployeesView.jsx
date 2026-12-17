import React, { useMemo, useState } from 'react';
import {
  Edit3,
  Eye,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { Avatar } from '../components/Avatar';
import {
  calculateEmployeeMonthlySummary,
  calculateExpectedMonthlySalary,
  formatCurrency,
} from '../utils/salaryCalculations';

export function EmployeesView({
  currentCompany,
  employees,
  attendanceRecords,
  transactions,
  monthKey,
  policy,
  onOpenAdd,
  onOpenEdit,
  onToggleEmployeeStatus,
  onDeleteEmployee,
  onViewProfile,
}) {
  const [statusFilter, setStatusFilter] = useState('Active');
  const [query, setQuery] = useState('');
  const [confirmDeleteEmp, setConfirmDeleteEmp] = useState(null);

  const companyEmployees = useMemo(
    () => employees.filter((e) => e.companyId === currentCompany?.companyId),
    [employees, currentCompany]
  );

  const activeCount = companyEmployees.filter((e) => e.status === 'Active').length;
  const inactiveCount = companyEmployees.filter((e) => e.status === 'Inactive').length;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return companyEmployees.filter((emp) => {
      const matchStatus = statusFilter === 'All' || emp.status === statusFilter;
      const matchQuery =
        !q ||
        emp.name.toLowerCase().includes(q) ||
        emp.id.toLowerCase().includes(q) ||
        (emp.designation || '').toLowerCase().includes(q) ||
        (emp.department || '').toLowerCase().includes(q) ||
        (emp.mobile || '').toLowerCase().includes(q);
      return matchStatus && matchQuery;
    });
  }, [companyEmployees, statusFilter, query]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Employees — {currentCompany?.name || 'Company'}
          </h1>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {activeCount} Active • {inactiveCount} Inactive (excluded from active totals)
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenAdd}
          className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-blue-500 to-indigo-600 px-4 py-2.5 text-xs sm:text-sm font-bold text-white shadow-md shadow-blue-600/25 active:scale-95"
        >
          <Plus size={16} />
          <span>Add Employee</span>
        </button>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="grid grid-cols-3 sm:flex items-center gap-2">
          {[
            { key: 'Active', label: `Active (${activeCount})` },
            { key: 'Inactive', label: `Inactive (${inactiveCount})` },
            { key: 'All', label: `All (${companyEmployees.length})` },
          ].map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setStatusFilter(tab.key)}
              className={`rounded-2xl px-3.5 py-2 text-xs font-bold transition ${
                statusFilter === tab.key
                  ? 'bg-gradient-to-r from-blue-500 to-indigo-600 text-white shadow-sm'
                  : 'border border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5 shadow-2xs sm:w-64 dark:border-slate-700 dark:bg-slate-800">
          <Search size={15} className="text-slate-400 shrink-0" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search name, ID, role..."
            className="w-full bg-transparent text-xs sm:text-sm font-medium text-slate-800 dark:text-white focus:outline-none"
          />
          {query && (
            <button type="button" onClick={() => setQuery('')}>
              <X size={14} className="text-slate-400" />
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
        {filtered.map((emp) => {
          const expectedMonthly = calculateExpectedMonthlySalary(emp);
          const monthSummary = calculateEmployeeMonthlySummary(
            emp,
            attendanceRecords,
            transactions,
            monthKey,
            policy
          );

          return (
            <div
              key={emp.id}
              onClick={() => onViewProfile(emp.id)}
              className="flex cursor-pointer flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs transition hover:border-blue-200 hover:shadow-md dark:border-slate-800 dark:bg-slate-900"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-3">
                    <Avatar employee={emp} size={48} online={emp.status === 'Active'} />
                    <div className="min-w-0">
                      <div className="truncate text-sm sm:text-base font-extrabold text-slate-900 dark:text-white">
                        {emp.name}
                      </div>
                      <div className="text-xs font-bold text-blue-600 dark:text-blue-400">
                        {emp.id}
                      </div>
                      <div className="truncate text-xs font-medium text-slate-500 dark:text-slate-400">
                        {emp.designation} • {emp.department}
                      </div>
                    </div>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                      emp.status === 'Active'
                        ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                        : 'bg-red-50 text-red-700 dark:bg-red-950/60 dark:text-red-300'
                    }`}
                  >
                    {emp.status}
                  </span>
                </div>

                <div className="mt-3 grid grid-cols-3 gap-2 rounded-xl bg-slate-50 p-2.5 text-center border border-slate-100 dark:border-slate-800 dark:bg-slate-800/70">
                  <div>
                    <div className="text-[10.5px] font-semibold text-slate-500">Daily</div>
                    <div className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-white">
                      {formatCurrency(emp.dailyRate)}
                    </div>
                  </div>
                  <div className="border-x border-slate-200 dark:border-slate-700">
                    <div className="text-[10.5px] font-semibold text-slate-500">Monthly</div>
                    <div className="text-xs sm:text-sm font-extrabold text-blue-700 dark:text-blue-400">
                      {formatCurrency(expectedMonthly)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10.5px] font-semibold text-slate-500">Earned</div>
                    <div className="text-xs sm:text-sm font-extrabold text-emerald-600">
                      {formatCurrency(monthSummary.totalEarnedSalary)}
                    </div>
                  </div>
                </div>
              </div>

              <div
                className="mt-3.5 flex items-center justify-between gap-2 border-t border-slate-100 pt-3 dark:border-slate-800"
                onClick={(e) => e.stopPropagation()}
              >
                <button
                  type="button"
                  onClick={() => onViewProfile(emp.id)}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-blue-50 py-2 text-xs font-bold text-blue-700 hover:bg-blue-100 dark:bg-blue-950/60 dark:text-blue-300"
                >
                  <Eye size={14} />
                  Dashboard
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onToggleEmployeeStatus(
                      emp.id,
                      emp.status === 'Active' ? 'Inactive' : 'Active'
                    )
                  }
                  className="rounded-xl border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300"
                  title={emp.status === 'Active' ? 'Deactivate' : 'Reactivate'}
                >
                  <RefreshCw size={14} />
                </button>
                <button
                  type="button"
                  onClick={() => onOpenEdit(emp)}
                  className="rounded-xl border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300"
                  title="Edit Employee"
                >
                  <Edit3 size={14} />
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDeleteEmp(emp)}
                  className="rounded-xl border border-red-200 p-2 text-red-600 hover:bg-red-50"
                  title="Delete Employee"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          );
        })}

        {filtered.length === 0 && (
          <div className="col-span-full rounded-2xl border border-dashed border-blue-200 bg-white p-8 text-center dark:border-slate-700 dark:bg-slate-900">
            <div className="text-sm font-extrabold text-slate-900 dark:text-white">
              No {statusFilter !== 'All' ? statusFilter : ''} employees in{' '}
              {currentCompany?.name}
            </div>
            <button
              type="button"
              onClick={onOpenAdd}
              className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-blue-500 to-indigo-600 px-5 py-2.5 text-xs font-bold text-white shadow-md"
            >
              <Plus size={15} />
              Add Employee
            </button>
          </div>
        )}
      </div>

      {confirmDeleteEmp && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
          onClick={() => setConfirmDeleteEmp(null)}
        >
          <div
            className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-2xl dark:bg-slate-900"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
              Delete {confirmDeleteEmp.name}?
            </h3>
            <p className="mt-1.5 text-xs text-slate-500">
              Removes {confirmDeleteEmp.id} and linked attendance &amp; salary records.
            </p>
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmDeleteEmp(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  onDeleteEmployee(confirmDeleteEmp.id);
                  setConfirmDeleteEmp(null);
                }}
                className="rounded-xl bg-red-600 px-4 py-2 text-xs font-bold text-white"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
