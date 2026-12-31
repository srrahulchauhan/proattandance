import React, { useMemo, useState } from 'react';
import {
  ArrowUpDown,
  Edit3,
  PlusCircle,
  Search,
  Trash2,
} from 'lucide-react';
import { formatDisplayDate } from '../utils/dateUtils';
import { formatCurrency } from '../utils/salaryCalculations';

export function TransactionsView({
  companies,
  currentCompany,
  employees,
  transactions,
  onOpenAddTransaction,
  onOpenEditTransaction,
  onDeleteTransaction,
}) {
  const [scope, setScope] = useState('company');
  const [typeFilter, setTypeFilter] = useState('All');
  const [methodFilter, setMethodFilter] = useState('All');
  const [monthFilter, setMonthFilter] = useState('All');
  const [query, setQuery] = useState('');
  const [sortBy, setSortBy] = useState('date-desc');
  const [deleteTarget, setDeleteTarget] = useState(null);

  const companyMap = useMemo(
    () => new Map(companies.map((c) => [c.companyId, c.name])),
    [companies]
  );
  const employeeMap = useMemo(
    () => new Map(employees.map((e) => [e.id, e.name])),
    [employees]
  );

  const months = useMemo(
    () => ['All', ...Array.from(new Set(transactions.map((t) => t.month || t.date?.slice(0, 7)).filter(Boolean))).sort().reverse()],
    [transactions]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = transactions.filter((t) => {
      if (scope === 'company' && currentCompany && t.companyId !== currentCompany.companyId) {
        return false;
      }
      if (typeFilter !== 'All' && t.type !== typeFilter) return false;
      if (methodFilter !== 'All' && t.paymentMethod !== methodFilter) return false;
      if (monthFilter !== 'All' && (t.month || t.date?.slice(0, 7)) !== monthFilter) {
        return false;
      }
      if (q) {
        const empName = employeeMap.get(t.employeeId) || '';
        const compName = companyMap.get(t.companyId) || '';
        return (
          (t.transactionNumber || '').toLowerCase().includes(q) ||
          (t.transactionId || '').toLowerCase().includes(q) ||
          empName.toLowerCase().includes(q) ||
          compName.toLowerCase().includes(q) ||
          (t.description || '').toLowerCase().includes(q)
        );
      }
      return true;
    });

    list.sort((a, b) => {
      if (sortBy === 'date-desc') return (b.date || '').localeCompare(a.date || '');
      if (sortBy === 'date-asc') return (a.date || '').localeCompare(b.date || '');
      if (sortBy === 'amt-desc') return Number(b.amount || 0) - Number(a.amount || 0);
      return Number(a.amount || 0) - Number(b.amount || 0);
    });
    return list;
  }, [
    transactions,
    scope,
    currentCompany,
    typeFilter,
    methodFilter,
    monthFilter,
    query,
    sortBy,
    employeeMap,
    companyMap,
  ]);

  const totalAmount = filtered.reduce((s, t) => s + Number(t.amount || 0), 0);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Transactions &amp; Payment Ledger
          </h1>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {filtered.length} transactions • Total {formatCurrency(totalAmount)}
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenAddTransaction}
          className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-blue-500 to-indigo-600 px-4 py-2.5 text-xs sm:text-sm font-bold text-white shadow-md shadow-blue-600/25"
        >
          <PlusCircle size={16} />
          Add Transaction
        </button>
      </div>

      {/* Filters */}
      <div className="rounded-3xl border border-slate-200/80 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setScope('company')}
              className={`rounded-xl px-3.5 py-1.5 text-xs font-bold ${
                scope === 'company'
                  ? 'bg-blue-600 text-white'
                  : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
              }`}
            >
              {currentCompany?.name || 'Current Company'}
            </button>
            <button
              type="button"
              onClick={() => setScope('all')}
              className={`rounded-xl px-3.5 py-1.5 text-xs font-bold ${
                scope === 'all'
                  ? 'bg-blue-600 text-white'
                  : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
              }`}
            >
              All Companies
            </button>
          </div>

          <button
            type="button"
            onClick={() =>
              setSortBy((s) =>
                s === 'date-desc'
                  ? 'date-asc'
                  : s === 'date-asc'
                  ? 'amt-desc'
                  : s === 'amt-desc'
                  ? 'amt-asc'
                  : 'date-desc'
              )
            }
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-700 dark:border-slate-700 dark:text-slate-300"
          >
            <ArrowUpDown size={14} />
            Sort: {sortBy}
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          <div className="flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 dark:border-slate-700 dark:bg-slate-800">
            <Search size={15} className="text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search Txn ID, employee..."
              className="w-full bg-transparent text-xs font-medium dark:text-white focus:outline-none"
            />
          </div>

          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          >
            <option value="All">All Types</option>
            <option value="Salary Payment">Salary Payment</option>
            <option value="Advance">Advance</option>
            <option value="Adjustment">Adjustment</option>
            <option value="Monthly Expense">Monthly Expense</option>
          </select>

          <select
            value={methodFilter}
            onChange={(e) => setMethodFilter(e.target.value)}
            className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          >
            <option value="All">All Methods</option>
            <option value="Bank Transfer">Bank Transfer</option>
            <option value="UPI">UPI</option>
            <option value="Cash">Cash</option>
            <option value="Other">Other</option>
          </select>

          <select
            value={monthFilter}
            onChange={(e) => setMonthFilter(e.target.value)}
            className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          >
            {months.map((m) => (
              <option key={m} value={m}>
                {m === 'All' ? 'All Months' : m}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Transactions: Mobile Cards + Desktop Table */}
      <div className="rounded-3xl border border-slate-200/80 bg-white p-4 sm:p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        {filtered.length === 0 ? (
          <div className="py-10 text-center text-xs font-semibold text-slate-400">
            No transactions match the current filters.
          </div>
        ) : (
          <>
            {/* Mobile Cards (< md) */}
            <div className="space-y-2.5 md:hidden">
              {filtered.map((tx) => (
                <div
                  key={tx.transactionId}
                  className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-3.5 space-y-2 dark:border-slate-800 dark:bg-slate-800/60"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="truncate text-sm font-extrabold text-slate-900 dark:text-white">
                        {employeeMap.get(tx.employeeId) || 'Company Expense'}
                      </div>
                      <div className="truncate text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                        {tx.type} • {formatDisplayDate(tx.date)}
                      </div>
                    </div>
                    <span className="shrink-0 text-sm font-extrabold text-slate-900 dark:text-white tabular-nums">
                      {formatCurrency(tx.amount)}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 text-[10.5px] font-bold">
                    <span className="rounded-full bg-blue-50 px-2 py-0.5 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300">
                      {tx.transactionNumber}
                    </span>
                    <span className="rounded-full bg-slate-200/80 px-2 py-0.5 text-slate-700 dark:bg-slate-700 dark:text-slate-200">
                      {tx.paymentMethod}
                    </span>
                    <span className="rounded-full bg-green-50 px-2 py-0.5 text-green-700 dark:bg-green-950/60 dark:text-green-300">
                      {tx.status || 'Paid'}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2 border-t border-slate-200/70 pt-2 dark:border-slate-700">
                    <span className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                      {companyMap.get(tx.companyId) || tx.companyId}
                      {tx.description ? ` • ${tx.description}` : ''}
                    </span>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => onOpenEditTransaction(tx)}
                        className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-blue-600 dark:border-slate-700 dark:bg-slate-900"
                        aria-label="Edit transaction"
                      >
                        <Edit3 size={13} />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(tx)}
                        className="flex h-8 w-8 items-center justify-center rounded-lg border border-red-200 bg-white text-red-600 dark:border-red-900 dark:bg-slate-900"
                        aria-label="Delete transaction"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop Table (>= md) */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full min-w-[780px] text-left text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-slate-100 text-[11px] font-bold uppercase text-slate-400 dark:border-slate-800">
                    <th className="py-2.5 pr-3">Txn Number</th>
                    <th className="py-2.5 px-3">Date</th>
                    <th className="py-2.5 px-3">Type</th>
                    <th className="py-2.5 px-3">Company / Employee</th>
                    <th className="py-2.5 px-3">Method</th>
                    <th className="py-2.5 px-3">Status</th>
                    <th className="py-2.5 px-3">Amount</th>
                    <th className="py-2.5 pl-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filtered.map((tx) => (
                    <tr key={tx.transactionId} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                      <td className="py-3 pr-3 font-extrabold text-blue-600">
                        <div>{tx.transactionNumber}</div>
                        <div className="text-[10px] font-medium text-slate-400">
                          {tx.transactionId}
                        </div>
                      </td>
                      <td className="py-3 px-3 font-semibold text-slate-700 dark:text-slate-300">
                        {formatDisplayDate(tx.date)}
                      </td>
                      <td className="py-3 px-3 font-bold text-slate-900 dark:text-white">
                        {tx.type}
                      </td>
                      <td className="py-3 px-3">
                        <div className="font-bold text-slate-900 dark:text-white">
                          {employeeMap.get(tx.employeeId) || 'Company Expense'}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {companyMap.get(tx.companyId) || tx.companyId} • {tx.description}
                        </div>
                      </td>
                      <td className="py-3 px-3 font-semibold">{tx.paymentMethod}</td>
                      <td className="py-3 px-3">
                        <span className="rounded-full bg-green-50 px-2.5 py-0.5 text-[11px] font-bold text-green-700 dark:bg-green-950/60 dark:text-green-300">
                          {tx.status || 'Paid'}
                        </span>
                      </td>
                      <td className="py-3 px-3 font-extrabold text-slate-900 dark:text-white tabular-nums">
                        {formatCurrency(tx.amount)}
                      </td>
                      <td className="py-3 pl-3 text-right">
                        <div className="inline-flex gap-1.5">
                          <button
                            type="button"
                            onClick={() => onOpenEditTransaction(tx)}
                            className="rounded-lg border border-slate-200 p-1.5 text-blue-600 dark:border-slate-700"
                          >
                            <Edit3 size={13} />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(tx)}
                            className="rounded-lg border border-red-200 p-1.5 text-red-600"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      {deleteTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
          onClick={() => setDeleteTarget(null)}
        >
          <div
            className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-2xl dark:bg-slate-900"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
              Delete {deleteTarget.transactionNumber}?
            </h3>
            <p className="mt-1 text-xs text-slate-500">
              Pending salary and totals will recalculate automatically.
            </p>
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  onDeleteTransaction(deleteTarget.transactionId);
                  setDeleteTarget(null);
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
