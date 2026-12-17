import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { getTodayISO } from '../utils/dateUtils';
import { formatCurrency } from '../utils/salaryCalculations';

const PAYMENT_METHODS = ['Cash', 'Bank Transfer', 'UPI', 'Other'];
const TX_TYPES = ['Salary Payment', 'Advance', 'Adjustment', 'Monthly Expense'];

export function TransactionModal({
  isOpen,
  mode,
  transaction,
  company,
  employees,
  initialEmployee,
  initialType,
  remainingPayable,
  onClose,
  onSave,
}) {
  const today = getTodayISO();
  const companyEmployees = employees.filter((e) => e.companyId === company?.companyId);

  const [type, setType] = useState(initialType || 'Salary Payment');
  const [employeeId, setEmployeeId] = useState('');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(today);
  const [paymentMethod, setPaymentMethod] = useState('Bank Transfer');
  const [status, setStatus] = useState('Paid');
  const [description, setDescription] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    if (mode === 'edit' && transaction) {
      setType(transaction.type || 'Salary Payment');
      setEmployeeId(transaction.employeeId || '');
      setAmount(String(transaction.amount || ''));
      setDate(transaction.date || today);
      setPaymentMethod(transaction.paymentMethod || 'Bank Transfer');
      setStatus(transaction.status || 'Paid');
      setDescription(transaction.description || '');
    } else {
      const t = initialType || 'Salary Payment';
      setType(t);
      setEmployeeId(
        t === 'Monthly Expense'
          ? ''
          : initialEmployee?.id || companyEmployees[0]?.id || ''
      );
      setAmount(remainingPayable > 0 ? String(remainingPayable) : '');
      setDate(today);
      setPaymentMethod('Bank Transfer');
      setStatus(t === 'Monthly Expense' ? 'Completed' : 'Paid');
      setDescription('');
    }
  }, [isOpen, mode, transaction, initialEmployee, initialType, remainingPayable, today]);

  if (!isOpen) return null;

  const needsEmployee = type !== 'Monthly Expense';

  const handleSubmit = (e) => {
    e.preventDefault();
    const num = Number(amount);
    if (!num || num <= 0) {
      setError('Enter a valid positive amount.');
      return;
    }
    if (needsEmployee && !employeeId) {
      setError('Please select an employee.');
      return;
    }

    onSave({
      ...(mode === 'edit' && transaction ? transaction : {}),
      companyId: company?.companyId || transaction?.companyId,
      employeeId: needsEmployee ? employeeId : '',
      type,
      amount: num,
      date,
      month: date.slice(0, 7),
      paymentMethod,
      status,
      description: description.trim() || `${type} (${paymentMethod})`,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/60 backdrop-blur-xs p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="animate-sheet-up w-full max-w-lg max-h-[90dvh] overflow-y-auto overscroll-contain rounded-t-3xl sm:rounded-2xl bg-white p-5 pb-[max(20px,env(safe-area-inset-bottom))] sm:p-6 shadow-2xl dark:bg-slate-900 dark:border dark:border-slate-800"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-slate-300 dark:bg-slate-700 sm:hidden" />

        <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
          <div>
            <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
              {mode === 'edit'
                ? `Edit ${transaction?.transactionNumber || 'Transaction'}`
                : 'Record Payment / Expense'}
            </h2>
            {remainingPayable > 0 && needsEmployee && (
              <p className="text-xs font-semibold text-blue-600">
                Pending Payable: {formatCurrency(remainingPayable)}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-bold text-red-700">
              {error}
            </div>
          )}

          <div>
            <label className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-300">
              Transaction Type
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {TX_TYPES.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setType(t)}
                  className={`rounded-xl border px-2 py-2 text-[11.5px] font-bold transition ${
                    type === t
                      ? 'border-blue-600 bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300'
                      : 'border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-300'
                  }`}
                >
                  {t === 'Salary Payment'
                    ? 'Salary Paid'
                    : t === 'Monthly Expense'
                    ? 'Expense'
                    : t}
                </button>
              ))}
            </div>
          </div>

          {needsEmployee && (
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
                Employee
              </label>
              <select
                value={employeeId}
                onChange={(e) => setEmployeeId(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              >
                <option value="">Select Employee</option>
                {companyEmployees.map((emp) => (
                  <option key={emp.id} value={emp.id}>
                    {emp.name} ({emp.id})
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
                Amount (₹) *
              </label>
              <input
                type="number"
                min="1"
                required
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-bold dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
                Payment Date
              </label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
                Payment Method
              </label>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              >
                {PAYMENT_METHODS.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
                Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              >
                <option value="Paid">Paid</option>
                <option value="Pending">Pending</option>
                <option value="Completed">Completed</option>
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
              Description / Notes
            </label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Reference number, UPI ID, or notes..."
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-medium dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-bold text-slate-600 dark:border-slate-700 dark:text-slate-300"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-gradient-to-r from-blue-500 to-indigo-600 px-5 py-2.5 text-sm font-bold text-white shadow-md shadow-blue-600/25"
            >
              {mode === 'edit' ? 'Update Transaction' : 'Save Transaction'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
