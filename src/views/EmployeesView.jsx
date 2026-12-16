import React, { useMemo, useState } from 'react';
import {
  Building2,
  Edit3,
  Eye,
  Plus,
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
  employees,
  attendanceRecords,
  payments,
  monthKey,
  policy,
  onOpenAdd,
  onOpenEdit,
  onDeleteEmployee,
  onViewProfile,
}) {
  const [statusFilter, setStatusFilter] = useState('All');
  const [companyFilter, setCompanyFilter] = useState('All');
  const [query, setQuery] = useState('');
  const [confirmDeleteEmp, setConfirmDeleteEmp] = useState(null);

  const companies = useMemo(
    () => ['All', ...Array.from(new Set(employees.map((e) => e.company).filter(Boolean)))],
    [employees]
  );

  const activeCount = employees.filter((e) => e.status === 'Active').length;
  const inactiveCount = employees.filter((e) => e.status === 'Inactive').length;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return employees.filter((emp) => {
      const matchStatus = statusFilter === 'All' || emp.status === statusFilter;
      const matchCompany = companyFilter === 'All' || emp.company === companyFilter;
      const matchQuery =
        !q ||
        emp.name.toLowerCase().includes(q) ||
        emp.id.toLowerCase().includes(q) ||
        emp.designation.toLowerCase().includes(q) ||
        emp.department.toLowerCase().includes(q) ||
        emp.mobile.toLowerCase().includes(q);
      return matchStatus && matchCompany && matchQuery;
    });
  }, [employees, statusFilter, companyFilter, query]);

  return (
    <div className="space-y-5">
      {/* Desktop Header */}
      <div className="hidden lg:flex items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
          Employees
        </h1>
        <button
          type="button"
          onClick={onOpenAdd}
          className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-blue-500 to-blue-700 px-4 py-2.5 text-sm font-bold text-white shadow-md shadow-blue-600/25 hover:brightness-105 active:scale-95"
        >
          <Plus size={16} />
          <span>Add Employee</span>
        </button>
      </div>

      {/* Filters & Search */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="grid grid-cols-3 sm:flex items-center gap-2">
          {[
            { key: 'All', label: `All (${employees.length})` },
            { key: 'Active', label: `Active (${activeCount})` },
            { key: 'Inactive', label: `Inactive (${inactiveCount})` },
          ].map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setStatusFilter(tab.key)}
              className={`rounded-2xl px-3 py-2 text-xs font-bold transition active:scale-95 ${
                statusFilter === tab.key
                  ? 'bg-gradient-to-r from-blue-500 to-blue-700 text-white shadow-sm shadow-blue-600/25'
                  : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:flex items-center gap-2">
          <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5 shadow-2xs lg:w-64">
            <Search size={15} className="text-slate-400 shrink-0" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search name, ID, mobile..."
              className="w-full bg-transparent text-xs sm:text-sm font-medium text-slate-800 focus:outline-none"
            />
            {query && (
              <button type="button" onClick={() => setQuery('')}>
                <X size={14} className="text-slate-400" />
              </button>
            )}
          </div>

          <select
            value={companyFilter}
            onChange={(e) => setCompanyFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs sm:text-sm font-semibold text-slate-700 focus:border-blue-500 focus:outline-none"
          >
            {companies.map((c) => (
              <option key={c} value={c}>
                {c === 'All' ? 'All Companies' : c}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Employee Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
        {filtered.map((emp) => {
          const expectedMonthly = calculateExpectedMonthlySalary(emp);
          const monthSummary = calculateEmployeeMonthlySummary(
            emp,
            attendanceRecords,
            payments,
            monthKey,
            policy
          );

          return (
            <div
              key={emp.id}
              role="button"
              tabIndex={0}
              onClick={() => onViewProfile(emp.id)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') onViewProfile(emp.id);
              }}
              className="flex cursor-pointer flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs transition hover:border-blue-200 hover:shadow-md active:scale-[0.985]"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-3 text-left">
                    <Avatar employee={emp} size={48} online={emp.status === 'Active'} />
                    <div className="min-w-0">
                      <div className="truncate text-sm sm:text-base font-extrabold text-slate-900">
                        {emp.name}
                      </div>
                      <div className="text-xs font-bold text-blue-600">{emp.id}</div>
                      <div className="truncate text-xs font-medium text-slate-500">
                        {emp.designation} • {emp.department}
                      </div>
                    </div>
                  </div>

                  <span
                    className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                      emp.status === 'Active'
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-red-50 text-red-700'
                    }`}
                  >
                    {emp.status}
                  </span>
                </div>

                <div className="mt-3 flex items-center gap-1.5 text-xs font-medium text-slate-500">
                  <Building2 size={13} className="text-slate-400" />
                  <span className="truncate">{emp.company}</span>
                  <span>•</span>
                  <span>Off: {emp.weeklyOff}</span>
                </div>

                {/* Daily Salary & Expected Monthly Salary */}
                <div className="mt-3 grid grid-cols-3 gap-2 rounded-xl bg-slate-50 p-2.5 text-center border border-slate-100">
                  <div>
                    <div className="text-[10.5px] font-semibold text-slate-500">
                      Daily Rate
                    </div>
                    <div className="text-xs sm:text-sm font-extrabold text-slate-900">
                      {formatCurrency(emp.dailyRate)}
                    </div>
                  </div>
                  <div className="border-x border-slate-200">
                    <div className="text-[10.5px] font-semibold text-slate-500">
                      Expected ({emp.monthlyWorkingDays}d)
                    </div>
                    <div className="text-xs sm:text-sm font-extrabold text-blue-700">
                      {formatCurrency(expectedMonthly)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10.5px] font-semibold text-slate-500">
                      Earned (Mo)
                    </div>
                    <div className="text-xs sm:text-sm font-extrabold text-emerald-700">
                      {formatCurrency(monthSummary.totalEarnedSalary)}
                    </div>
                  </div>
                </div>
              </div>

              <div
                className="mt-3.5 flex items-center justify-between gap-2 border-t border-slate-100 pt-3"
                onClick={(e) => e.stopPropagation()}
              >
                <button
                  type="button"
                  onClick={() => onViewProfile(emp.id)}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-blue-50 py-2 text-xs font-bold text-blue-700 hover:bg-blue-100 active:scale-95"
                >
                  <Eye size={14} />
                  Salary Dashboard
                </button>
                <button
                  type="button"
                  onClick={() => onOpenEdit(emp)}
                  className="rounded-xl border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 hover:text-blue-600 active:scale-95"
                  title="Edit Employee"
                >
                  <Edit3 size={15} />
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDeleteEmp(emp)}
                  className="rounded-xl border border-red-200 p-2 text-red-600 hover:bg-red-50 active:scale-95"
                  title="Delete Employee"
                >
                  <Trash2 size={15} />
                </button>
              </div>
            </div>
          );
        })}

        {filtered.length === 0 && (
          <div className="col-span-full rounded-2xl border border-dashed border-blue-200 bg-white p-8 text-center">
            <div className="text-sm font-extrabold text-slate-900">
              {employees.length === 0
                ? 'No employee profiles created yet'
                : 'No employees match your search or filters'}
            </div>
            <p className="mt-1 text-xs font-medium text-slate-500">
              {employees.length === 0
                ? 'Add your first employee to configure daily salary rate and start tracking attendance.'
                : 'Try clearing search or changing status/company filters.'}
            </p>
            {employees.length === 0 && (
              <button
                type="button"
                onClick={onOpenAdd}
                className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-blue-500 to-blue-700 px-5 py-2.5 text-xs font-bold text-white shadow-md shadow-blue-600/25"
              >
                <Plus size={15} />
                Create First Employee
              </button>
            )}
          </div>
        )}
      </div>

      {/* Delete Confirmation Modal */}
      {confirmDeleteEmp && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
          onClick={() => setConfirmDeleteEmp(null)}
        >
          <div
            className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-base font-extrabold text-slate-900">
              Delete {confirmDeleteEmp.name}?
            </h3>
            <p className="mt-1.5 text-xs text-slate-500">
              This will remove employee profile <strong>{confirmDeleteEmp.id}</strong> and
              their linked attendance &amp; salary records.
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
