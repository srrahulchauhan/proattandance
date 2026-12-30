import React, { useEffect, useState } from 'react';
import { Camera, Trash2, X } from 'lucide-react';
import { getTodayISO } from '../utils/dateUtils';
import { compressImageFile } from '../utils/imageUtils';
import { formatCurrency } from '../utils/salaryCalculations';

const WEEKLY_OFF_OPTIONS = ['Sunday', 'Saturday', 'Friday', 'None'];

export function EmployeeFormModal({
  isOpen,
  mode,
  employee,
  employees = [],
  currentCompany,
  generatedId,
  onClose,
  onSave,
}) {
  const today = getTodayISO();
  const defaultWorking = Number(currentCompany?.workingDaysPerMonth || 26);

  const [form, setForm] = useState({
    id: generatedId,
    name: '',
    photo: '',
    mobile: '',
    email: '',
    department: 'Development',
    designation: '',
    joiningDate: today,
    monthlySalary: 20800,
    dailyRate: 800,
    rateEffectiveDate: today,
    rateApplyScope: 'all',
    monthlyWorkingDays: defaultWorking,
    weeklyOff: 'Sunday',
    status: 'Active',
    gender: 'male',
  });

  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    if (mode === 'edit' && employee) {
      const days = Number(employee.monthlyWorkingDays || defaultWorking || 26);
      const daily = Number(employee.dailyRate || 0);
      const monthly = Number(employee.monthlySalary || Math.round(daily * days));
      setForm({
        id: employee.id,
        name: employee.name || '',
        photo: employee.photo || '',
        mobile: employee.mobile || '',
        email: employee.email || '',
        department: employee.department || '',
        designation: employee.designation || '',
        joiningDate: employee.joiningDate || today,
        monthlySalary: monthly,
        dailyRate: daily,
        rateEffectiveDate: today,
        rateApplyScope: 'all',
        monthlyWorkingDays: days,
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
        email: '',
        department: 'Development',
        designation: '',
        joiningDate: today,
        monthlySalary: 20800,
        dailyRate: 800,
        rateEffectiveDate: today,
        rateApplyScope: 'all',
        monthlyWorkingDays: defaultWorking,
        weeklyOff: 'Sunday',
        status: 'Active',
        gender: 'male',
      });
    }
  }, [isOpen, mode, employee, generatedId, defaultWorking, today]);

  if (!isOpen) return null;

  const rateChanged =
    mode === 'edit' && employee && Number(form.dailyRate) !== Number(employee.dailyRate);
  const idChanged =
    mode === 'edit' &&
    employee &&
    form.id.trim() !== String(employee.id || '').trim();

  const handlePhotoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const compressed = await compressImageFile(file, 320, 0.78);
    if (compressed) {
      setForm((prev) => ({ ...prev, photo: compressed }));
    }
  };

  const handleMonthlyChange = (val) => {
    const m = Number(val || 0);
    const days = Math.max(1, Number(form.monthlyWorkingDays || 26));
    setForm((prev) => ({
      ...prev,
      monthlySalary: val,
      dailyRate: Math.round(m / days),
    }));
  };

  const handleDailyChange = (val) => {
    const d = Number(val || 0);
    const days = Math.max(1, Number(form.monthlyWorkingDays || 26));
    setForm((prev) => ({
      ...prev,
      dailyRate: val,
      monthlySalary: Math.round(d * days),
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const cleanedId = String(form.id || '').trim();
    if (!cleanedId) {
      setError('Employee ID is required.');
      return;
    }
    if (!/^[A-Za-z0-9._-]{2,32}$/.test(cleanedId)) {
      setError('Employee ID must be 2–32 characters (letters, numbers, -, _, . only).');
      return;
    }
    const previousId = mode === 'edit' && employee ? String(employee.id) : null;
    const isDuplicate = (employees || []).some(
      (emp) =>
        emp.id !== previousId &&
        String(emp.id || '').trim().toLowerCase() === cleanedId.toLowerCase()
    );
    if (isDuplicate) {
      setError(`Employee ID "${cleanedId}" is already assigned to another employee.`);
      return;
    }
    if (!form.name.trim()) {
      setError('Employee name is required.');
      return;
    }
    if (!form.mobile.trim()) {
      setError('Mobile number is required.');
      return;
    }
    if (Number(form.dailyRate) < 0 || Number(form.monthlyWorkingDays) <= 0) {
      setError('Enter valid salary and working days.');
      return;
    }

    onSave({
      ...form,
      id: cleanedId,
      previousId,
      name: form.name.trim(),
      mobile: form.mobile.trim(),
      email: form.email.trim(),
      companyId: employee?.companyId || currentCompany?.companyId || 'COMP001',
      company: currentCompany?.name || employee?.company || 'Company',
      department: form.department.trim() || 'General',
      designation: form.designation.trim() || 'Staff',
      monthlySalary: Number(form.monthlySalary),
      dailyRate: Number(form.dailyRate),
      monthlyWorkingDays: Number(form.monthlyWorkingDays),
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/60 backdrop-blur-xs p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="animate-sheet-up w-full max-w-2xl max-h-[90dvh] overflow-y-auto overscroll-contain rounded-t-3xl sm:rounded-2xl bg-white p-5 pb-[max(20px,env(safe-area-inset-bottom))] sm:p-6 shadow-2xl dark:bg-slate-900 dark:border dark:border-slate-800"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-slate-300 dark:bg-slate-700 sm:hidden" />

        <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
          <div>
            <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
              {mode === 'edit' ? `Edit Employee (${employee?.id || form.id})` : 'New Employee'}
            </h2>
            <p className="text-xs font-semibold text-blue-600 dark:text-blue-400">
              Company: {currentCompany?.name || 'Workspace'}
            </p>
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
            <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700">
              {error}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-slate-50 p-3.5 border border-slate-100 dark:bg-slate-800/70 dark:border-slate-700">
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
              <div className="flex flex-wrap items-center gap-2">
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-xs font-bold text-blue-600 border border-blue-200 dark:bg-slate-800 dark:border-slate-600 dark:text-blue-400">
                  <Camera size={14} />
                  <span>Photo</span>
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
                    className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1.5 text-xs font-semibold text-red-600 border border-red-200"
                  >
                    <Trash2 size={13} />
                    Remove
                  </button>
                )}
              </div>
            </div>

            <div className="w-full sm:w-48 rounded-xl bg-white px-3 py-2 border border-slate-200 focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-500/15 dark:bg-slate-900 dark:border-slate-700">
              <label
                htmlFor="employee-id-input"
                className="block text-[10.5px] font-bold uppercase tracking-wider text-slate-400"
              >
                Employee ID *
              </label>
              <input
                id="employee-id-input"
                type="text"
                value={form.id}
                onChange={(e) => {
                  setForm((prev) => ({ ...prev, id: e.target.value }));
                  if (error) setError('');
                }}
                placeholder="e.g. EMP001"
                maxLength={32}
                className="mt-0.5 w-full bg-transparent text-sm font-extrabold text-blue-700 focus:outline-none dark:text-blue-400"
              />
              {idChanged && (
                <p className="mt-1 text-[10px] font-semibold text-amber-600 dark:text-amber-400">
                  Linked attendance, payments &amp; shift history will update automatically.
                </p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
                Employee Name *
              </label>
              <input
                type="text"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Rahul Chauhan"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold dark:border-slate-700 dark:bg-slate-800 dark:text-white focus:border-blue-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
                Mobile Number *
              </label>
              <input
                type="tel"
                value={form.mobile}
                onChange={(e) => setForm({ ...form, mobile: e.target.value })}
                placeholder="+91 9876543210"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-medium dark:border-slate-700 dark:bg-slate-800 dark:text-white focus:border-blue-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
                Email
              </label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="name@company.com"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-medium dark:border-slate-700 dark:bg-slate-800 dark:text-white focus:border-blue-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
                Department
              </label>
              <input
                type="text"
                value={form.department}
                onChange={(e) => setForm({ ...form, department: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-medium dark:border-slate-700 dark:bg-slate-800 dark:text-white focus:border-blue-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
                Designation
              </label>
              <input
                type="text"
                value={form.designation}
                onChange={(e) => setForm({ ...form, designation: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-medium dark:border-slate-700 dark:bg-slate-800 dark:text-white focus:border-blue-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
                Joining Date
              </label>
              <input
                type="date"
                value={form.joiningDate}
                onChange={(e) => setForm({ ...form, joiningDate: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-medium dark:border-slate-700 dark:bg-slate-800 dark:text-white focus:border-blue-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="rounded-2xl border border-blue-100 bg-blue-50/60 p-4 space-y-3 dark:border-blue-900 dark:bg-blue-950/40">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-extrabold uppercase tracking-wider text-blue-700 dark:text-blue-300">
                Salary Configuration
              </span>
              <span className="rounded-full bg-blue-600 px-3 py-1 text-xs font-bold text-white">
                Daily: {formatCurrency(form.dailyRate)} • Monthly:{' '}
                {formatCurrency(form.monthlySalary)}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
                  Monthly Salary (₹)
                </label>
                <input
                  type="number"
                  min="0"
                  value={form.monthlySalary}
                  onChange={(e) => handleMonthlyChange(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-bold dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
                  Daily Salary (₹)
                </label>
                <input
                  type="number"
                  min="0"
                  value={form.dailyRate}
                  onChange={(e) => handleDailyChange(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-bold dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
                  Working Days / Month
                </label>
                <input
                  type="number"
                  min="1"
                  max="31"
                  value={form.monthlyWorkingDays}
                  onChange={(e) => {
                    const days = Math.max(1, Number(e.target.value || 26));
                    setForm((prev) => ({
                      ...prev,
                      monthlyWorkingDays: e.target.value,
                      dailyRate: Math.round(Number(prev.monthlySalary || 0) / days),
                    }));
                  }}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-bold dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>
            </div>

            {rateChanged && (
              <div className="space-y-2 rounded-xl border border-blue-200 bg-white p-3 dark:border-slate-700 dark:bg-slate-900">
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, rateApplyScope: 'all' })}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-bold ${
                      form.rateApplyScope === 'all'
                        ? 'border-blue-600 bg-blue-600 text-white'
                        : 'border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                    }`}
                  >
                    Apply to All Dates
                  </button>
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, rateApplyScope: 'effective' })}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-bold ${
                      form.rateApplyScope === 'effective'
                        ? 'border-blue-600 bg-blue-600 text-white'
                        : 'border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                    }`}
                  >
                    From Effective Date
                  </button>
                  {form.rateApplyScope === 'effective' && (
                    <input
                      type="date"
                      value={form.rateEffectiveDate}
                      onChange={(e) =>
                        setForm({ ...form, rateEffectiveDate: e.target.value })
                      }
                      className="rounded-lg border border-blue-300 px-2.5 py-1 text-xs font-bold dark:border-slate-600 dark:bg-slate-800 dark:text-white"
                    />
                  )}
                </div>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
                Weekly Off
              </label>
              <select
                value={form.weeklyOff}
                onChange={(e) => setForm({ ...form, weeklyOff: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-medium dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              >
                {WEEKLY_OFF_OPTIONS.map((w) => (
                  <option key={w} value={w}>
                    {w}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
                Employee Status
              </label>
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-bold dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              >
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
                Avatar Style
              </label>
              <select
                value={form.gender}
                onChange={(e) => setForm({ ...form, gender: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-medium dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              >
                <option value="male">Male</option>
                <option value="female">Female</option>
              </select>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-bold text-slate-600 dark:border-slate-700 dark:text-slate-300"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-gradient-to-r from-blue-500 to-indigo-600 px-5 py-2.5 text-sm font-bold text-white shadow-md shadow-blue-600/25 hover:brightness-105"
            >
              {mode === 'edit' ? 'Save Changes' : 'Create Employee'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
