import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { getTodayISO } from '../utils/dateUtils';
import { formatCurrency } from '../utils/salaryCalculations';

export function PaymentModal({
  isOpen,
  employee,
  monthKey,
  remainingPayable,
  onClose,
  onSave,
}) {
  const [type, setType] = useState('Salary Payment');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(getTodayISO());
  const [note, setNote] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setType('Salary Payment');
    setAmount(remainingPayable > 0 ? String(remainingPayable) : '');
    setDate(getTodayISO());
    setNote('');
  }, [isOpen, remainingPayable]);

  if (!isOpen || !employee) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    const num = Number(amount);
    if (!num || num <= 0) return;
    onSave({
      employeeId: employee.id,
      month: monthKey,
      date,
      type,
      amount: num,
      note: note.trim() || `${type} recorded`,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 backdrop-blur-xs p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="animate-sheet-up w-full max-w-md max-h-[90dvh] overflow-y-auto overscroll-contain rounded-t-3xl sm:rounded-2xl bg-white p-5 pb-[max(20px,env(safe-area-inset-bottom))] sm:p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-slate-300 sm:hidden" />
        <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
          <div>
            <h2 className="text-lg font-extrabold text-slate-900">Record Payment</h2>
            <p className="text-xs text-slate-500">
              {employee.name} ({employee.id}) • Remaining:{' '}
              <strong className="text-blue-600">{formatCurrency(remainingPayable)}</strong>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-2 text-slate-500 hover:bg-slate-100"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-bold text-slate-700">
              Transaction Type
            </label>
            <div className="grid grid-cols-3 gap-2">
              {['Salary Payment', 'Advance', 'Adjustment'].map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setType(t)}
                  className={`rounded-xl border px-2 py-2 text-xs font-bold transition ${
                    type === t
                      ? 'border-blue-600 bg-blue-50 text-blue-700'
                      : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {t === 'Salary Payment' ? 'Paid Salary' : t}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">
                Amount (₹)
              </label>
              <input
                type="number"
                min="1"
                required
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-bold focus:border-blue-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Date</label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold focus:border-blue-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">Note</label>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="UPI / Bank transfer / Cash..."
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-medium focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-bold text-slate-600"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-gradient-to-r from-blue-500 to-blue-700 px-5 py-2.5 text-sm font-bold text-white shadow-md shadow-blue-600/25"
            >
              Save Transaction
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
