import React, { useEffect, useState } from 'react';
import { Camera, Trash2, X } from 'lucide-react';
import { getTodayISO } from '../utils/dateUtils';
import { formatCurrency } from '../utils/salaryCalculations';

const WEEKLY_OFF_OPTIONS = ['Sunday', 'Saturday', 'Friday', 'None'];

export function EmployeeFormModal({
  isOpen,
  mode,
  employee,
  generatedId,
  onClose,
  onSave,
}) {
  const [form, setForm] = useState({
    id: generatedId,
    name: '',
    photo: '',
    mobile: '',
    company: 'ABC Tech Pvt Ltd',
    department: 'Development',
    designation: '',
    joiningDate: getTodayISO(),
    dailyRate: 800,
    rateEffectiveDate: getTodayISO(),
    rateApplyScope: 'all',
    monthlyWorkingDays: 26,
    weeklyOff: 'Sunday',
    status: 'Active',
    gender: 'male',
  });

  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    if (mode === 'edit' && employee) {
      setForm({
        id: employee.id,
        name: employee.name || '',
        photo: employee.photo || '',
        mobile: employee.mobile || '',
        company: employee.company || '',
        department: employee.department || '',
        designation: employee.designation || '',
        joiningDate: employee.joiningDate || getTodayISO(),
        dailyRate: Number(employee.dailyRate || 0),
        rateEffectiveDate: getTodayISO(),
        rateApplyScope: 'all',
        monthlyWorkingDays: Number(employee.monthlyWorkingDays || 26),
        weeklyOff: employee.weeklyOff || 'Sunday',
        status: employee.status || 'Active',
        gender: employee.gender || 'male',
      });
    } else {
      setForm({
        id: generatedId,
        name: '',
        photo: '',
        mobile: '',
        company: 'ABC Tech Pvt Ltd',
        department: 'Development',
        designation: '',
        joiningDate: getTodayISO(),
        dailyRate: 800,
        rateEffectiveDate: getTodayISO(),
        rateApplyScope: 'all',
        monthlyWorkingDays: 26,
        weeklyOff: 'Sunday',
        status: 'Active',
        gender: 'male',
      });
    }
  }, [isOpen, mode, employee, generatedId]);

  if (!isOpen) return null;

  const expectedMonthly =
    Number(form.dailyRate || 0) * Number(form.monthlyWorkingDays || 0);
  const rateChanged =
    mode === 'edit' && employee && Number(form.dailyRate) !== Number(employee.dailyRate);

  const handlePhotoUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setForm((prev) => ({ ...prev, photo: reader.result }));
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.name.trim()) {
      setError('Employee name is required.');
      return;
    }
    if (!form.mobile.trim()) {
      setError('Mobile number is required.');
      return;
    }
    if (Number(form.dailyRate) < 0 || Number(form.monthlyWorkingDays) <= 0) {
      setError('Enter valid daily salary rate and working days.');
      return;
    }

    onSave({
      ...form,
      name: form.name.trim(),
      mobile: form.mobile.trim(),
      company: form.company.trim() || 'ABC Tech Pvt Ltd',
      department: form.department.trim() || 'General',
      designation: form.designation.trim() || 'Staff',
      dailyRate: Number(form.dailyRate),
      monthlyWorkingDays: Number(form.monthlyWorkingDays),
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 backdrop-blur-xs p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="animate-sheet-up w-full max-w-2xl max-h-[90dvh] overflow-y-auto overscroll-contain rounded-t-3xl sm:rounded-2xl bg-white p-5 pb-[max(20px,env(safe-area-inset-bottom))] sm:p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-slate-300 sm:hidden" />
        <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
          <h2 className="text-lg font-extrabold text-slate-900">
            {mode === 'edit' ? `Edit Employee (${form.id})` : 'New Employee'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-2 text-slate-500 hover:bg-slate-100"
            aria-label="Close"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700">
              {error}
            </div>
          )}

          {/* Profile Photo & Auto ID */}
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-slate-50 p-3.5 border border-slate-100">
            <div className="flex items-center gap-3">
              <div className="relative h-14 w-14 overflow-hidden rounded-full bg-blue-100 ring-2 ring-white shadow-sm flex items-center justify-center">
                {form.photo ? (
                  <img src={form.photo} alt="Preview" className="h-full w-full object-cover" />
                ) : (
                  <span className="text-sm font-extrabold text-blue-700">
                    {form.name ? form.name.slice(0, 2).toUpperCase() : 'NEW'}
                  </span>
                )}
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-xs font-bold text-blue-600 border border-blue-200 hover:bg-blue-50">
                    <Camera size={14} />
                    <span>Upload Photo</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={handlePhotoUpload}
                    />
                  </label>
                  {form.photo && (
                    <button
                      type="button"
                      onClick={() => setForm((prev) => ({ ...prev, photo: '' }))}
                      className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1.5 text-xs font-semibold text-red-600 border border-red-200 hover:bg-red-50"
                    >
                      <Trash2 size={13} />
                      Remove
                    </button>
                  )}
                </div>
              </div>
            </div>

            <div className="rounded-xl bg-white px-3.5 py-2 border border-slate-200">
              <div className="text-[10.5px] font-bold uppercase tracking-wider text-slate-400">
                Employee ID (Auto)
              </div>
              <div className="text-sm font-extrabold text-blue-700">{form.id}</div>
            </div>
          </div>

          {/* Core Identity Fields */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">
                Employee Name *
              </label>
              <input
                type="text"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g. Rahul Chauhan"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-medium focus:border-blue-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">
                Mobile Number *
              </label>
              <input
                type="tel"
                value={form.mobile}
                onChange={(e) => setForm({ ...form, mobile: e.target.value })}
                placeholder="+91 9876543210"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-medium focus:border-blue-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Company</label>
              <input
                type="text"
                value={form.company}
                onChange={(e) => setForm({ ...form, company: e.target.value })}
                placeholder="ABC Tech Pvt Ltd"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-medium focus:border-blue-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Department</label>
              <input
                type="text"
                value={form.department}
                onChange={(e) => setForm({ ...form, department: e.target.value })}
                placeholder="Development"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-medium focus:border-blue-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Designation</label>
              <input
                type="text"
                value={form.designation}
                onChange={(e) => setForm({ ...form, designation: e.target.value })}
                placeholder="Software Developer"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-medium focus:border-blue-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Joining Date</label>
              <input
                type="date"
                value={form.joiningDate}
                onChange={(e) => setForm({ ...form, joiningDate: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-medium focus:border-blue-500 focus:outline-none"
              />
            </div>
          </div>

          {/* Salary Configuration */}
          <div className="rounded-2xl border border-blue-100 bg-blue-50/50 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-extrabold uppercase tracking-wider text-blue-700">
                Individual Daily Salary Setup
              </span>
              <span className="rounded-full bg-blue-600 px-3 py-1 text-xs font-bold text-white">
                Expected Monthly: {formatCurrency(expectedMonthly)}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  Daily Salary Rate (₹)
                </label>
                <input
                  type="number"
                  min="0"
                  value={form.dailyRate}
                  onChange={(e) => setForm({ ...form, dailyRate: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-bold text-slate-900 focus:border-blue-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  Monthly Working Days
                </label>
                <input
                  type="number"
                  min="1"
                  max="31"
                  value={form.monthlyWorkingDays}
                  onChange={(e) =>
                    setForm({ ...form, monthlyWorkingDays: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-bold text-slate-900 focus:border-blue-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  {rateChanged && form.rateApplyScope === 'effective'
                    ? 'Rate Effective Date *'
                    : 'Weekly Off'}
                </label>
                {rateChanged && form.rateApplyScope === 'effective' ? (
                  <input
                    type="date"
                    value={form.rateEffectiveDate}
                    onChange={(e) =>
                      setForm({ ...form, rateEffectiveDate: e.target.value })
                    }
                    className="w-full rounded-xl border border-blue-300 bg-white px-3 py-2 text-sm font-semibold text-blue-700 focus:border-blue-500 focus:outline-none"
                  />
                ) : (
                  <select
                    value={form.weeklyOff}
                    onChange={(e) => setForm({ ...form, weeklyOff: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium focus:border-blue-500 focus:outline-none"
                  >
                    {WEEKLY_OFF_OPTIONS.map((w) => (
                      <option key={w} value={w}>
                        {w}
                      </option>
                    ))}
                  </select>
                )}
              </div>
            </div>

            {rateChanged && (
              <div className="space-y-2 rounded-xl border border-blue-200 bg-white p-3">
                <div className="text-[11.5px] font-bold text-slate-700">
                  How should the new rate ({formatCurrency(form.dailyRate)}/day) apply?
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, rateApplyScope: 'all' })}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-bold transition ${
                      form.rateApplyScope === 'all'
                        ? 'border-blue-600 bg-blue-600 text-white'
                        : 'border-slate-200 bg-slate-50 text-slate-700'
                    }`}
                  >
                    Apply to All Attendance Dates
                  </button>
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, rateApplyScope: 'effective' })}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-bold transition ${
                      form.rateApplyScope === 'effective'
                        ? 'border-blue-600 bg-blue-600 text-white'
                        : 'border-slate-200 bg-slate-50 text-slate-700'
                    }`}
                  >
                    From Effective Date Only
                  </button>
                </div>
                <p className="text-[11px] font-medium text-blue-700">
                  {form.rateApplyScope === 'all'
                    ? `Every marked attendance (past, today & future) will use ${formatCurrency(
                        form.dailyRate
                      )}/day.`
                    : `Attendance on or after ${form.rateEffectiveDate} will use ${formatCurrency(
                        form.dailyRate
                      )}/day; earlier dates keep the old rate.`}
                </p>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {rateChanged && form.rateApplyScope === 'effective' && (
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">Weekly Off</label>
                <select
                  value={form.weeklyOff}
                  onChange={(e) => setForm({ ...form, weeklyOff: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-medium focus:border-blue-500 focus:outline-none"
                >
                  {WEEKLY_OFF_OPTIONS.map((w) => (
                    <option key={w} value={w}>
                      {w}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">
                Employee Status
              </label>
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-medium focus:border-blue-500 focus:outline-none"
              >
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">
                Avatar Style
              </label>
              <select
                value={form.gender}
                onChange={(e) => setForm({ ...form, gender: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-medium focus:border-blue-500 focus:outline-none"
              >
                <option value="male">Male Avatar</option>
                <option value="female">Female Avatar</option>
              </select>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-bold text-slate-600 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-gradient-to-r from-blue-500 to-blue-700 px-5 py-2.5 text-sm font-bold text-white shadow-md shadow-blue-600/25 hover:brightness-105"
            >
              {mode === 'edit' ? 'Save Changes' : 'Create Employee'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
