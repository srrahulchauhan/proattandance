import React, { useEffect, useState } from 'react';
import { CheckCircle2, FileText, Trash2, Upload, X } from 'lucide-react';
import { calculateDurationFromDates, getTodayISO } from '../utils/dateUtils';
import { compressImageFile } from '../utils/imageUtils';
import { formatCurrency } from '../utils/salaryCalculations';

const EMPLOYMENT_TYPES = ['Full-Time', 'Part-Time', 'Contract', 'Intern', 'Freelance'];

function readFileAsDataUrl(file, cb, onError) {
  if (!file) return;
  if (file.size > 1.5 * 1024 * 1024) {
    onError?.('File must be under 1.5 MB so browser storage persists reliably.');
    return;
  }
  const reader = new FileReader();
  reader.onload = () => {
    if (typeof reader.result === 'string') {
      cb({ name: file.name, dataUrl: reader.result });
    }
  };
  reader.readAsDataURL(file);
}

export function CompanyFormModal({
  isOpen,
  mode,
  company,
  generatedCompanyId,
  onClose,
  onSave,
}) {
  const today = getTodayISO();
  const [tab, setTab] = useState('company');
  const [error, setError] = useState('');
  const [form, setForm] = useState({
    companyId: generatedCompanyId,
    name: '',
    logo: '',
    brandColor: '#1668E3',
    location: '',
    address: '',
    department: '',
    designation: '',
    employmentType: 'Full-Time',
    joiningDate: today,
    leavingDate: '',
    status: 'Active',
    monthlySalary: 26000,
    dailySalary: 1000,
    salaryType: 'Monthly',
    salaryPaymentDate: '5',
    workingDaysPerMonth: 26,
    salaryNotes: '',
    offerLetterReceived: 'Yes',
    offerLetterFile: null,
    offerLetterDate: today,
    offerLetterNotes: '',
    documents: {
      appointmentLetter: null,
      relievingLetter: null,
      experienceLetter: null,
      otherDocuments: null,
    },
  });

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    setTab('company');
    if (mode === 'edit' && company) {
      setForm({
        ...company,
        documents: {
          appointmentLetter: company.documents?.appointmentLetter || null,
          relievingLetter: company.documents?.relievingLetter || null,
          experienceLetter: company.documents?.experienceLetter || null,
          otherDocuments: company.documents?.otherDocuments || null,
        },
      });
    } else {
      setForm({
        companyId: generatedCompanyId,
        name: '',
        logo: '',
        brandColor: '#1668E3',
        location: '',
        address: '',
        department: '',
        designation: '',
        employmentType: 'Full-Time',
        joiningDate: today,
        leavingDate: '',
        status: 'Active',
        monthlySalary: 26000,
        dailySalary: 1000,
        salaryType: 'Monthly',
        salaryPaymentDate: '5',
        workingDaysPerMonth: 26,
        salaryNotes: '',
        offerLetterReceived: 'Yes',
        offerLetterFile: null,
        offerLetterDate: today,
        offerLetterNotes: '',
        documents: {
          appointmentLetter: null,
          relievingLetter: null,
          experienceLetter: null,
          otherDocuments: null,
        },
      });
    }
  }, [isOpen, mode, company, generatedCompanyId, today]);

  if (!isOpen) return null;

  const duration = calculateDurationFromDates(
    form.joiningDate,
    form.status === 'Inactive' ? form.leavingDate || today : today
  );

  const handleMonthlyChange = (val) => {
    const monthly = Number(val || 0);
    const days = Math.max(1, Number(form.workingDaysPerMonth || 26));
    setForm((prev) => ({
      ...prev,
      monthlySalary: val,
      dailySalary: Math.round(monthly / days),
    }));
  };

  const handleDailyChange = (val) => {
    const daily = Number(val || 0);
    const days = Math.max(1, Number(form.workingDaysPerMonth || 26));
    setForm((prev) => ({
      ...prev,
      dailySalary: val,
      monthlySalary: Math.round(daily * days),
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.name.trim()) {
      setError('Company Name is required.');
      setTab('company');
      return;
    }
    if (form.status === 'Inactive' && !form.leavingDate) {
      setError('Please enter Leaving Date for an Inactive company.');
      setTab('company');
      return;
    }
    onSave({
      ...form,
      name: form.name.trim(),
      monthlySalary: Number(form.monthlySalary || 0),
      dailySalary: Number(form.dailySalary || 0),
      workingDaysPerMonth: Math.max(1, Number(form.workingDaysPerMonth || 26)),
    });
  };

  const docFields = [
    { key: 'appointmentLetter', label: 'Appointment Letter' },
    { key: 'relievingLetter', label: 'Relieving Letter' },
    { key: 'experienceLetter', label: 'Experience Letter' },
    { key: 'otherDocuments', label: 'Other Employment Documents' },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/60 backdrop-blur-xs p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="animate-sheet-up w-full max-w-3xl max-h-[92dvh] overflow-y-auto overscroll-contain rounded-t-3xl sm:rounded-2xl bg-white p-5 pb-[max(20px,env(safe-area-inset-bottom))] sm:p-6 shadow-2xl dark:bg-slate-900 dark:border dark:border-slate-800"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-slate-300 dark:bg-slate-700 sm:hidden" />

        <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
          <div>
            <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
              {mode === 'edit' ? `Edit Company (${form.companyId})` : 'Add New Company'}
            </h2>
            <p className="text-xs font-semibold text-blue-600 dark:text-blue-400">
              Duration: {duration.formatted}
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

        {/* Section Tabs */}
        <div className="mb-4 grid grid-cols-3 gap-2">
          {[
            { id: 'company', label: 'Company Info' },
            { id: 'salary', label: 'Salary Setup' },
            { id: 'docs', label: 'Offer & Docs' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`rounded-xl py-2 text-xs font-bold transition ${
                tab === t.id
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-bold text-red-700 dark:border-red-900 dark:bg-red-950/60 dark:text-red-300">
              {error}
            </div>
          )}

          {tab === 'company' && (
            <div className="space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-slate-50 p-3 dark:bg-slate-800/70">
                <div className="flex items-center gap-3">
                  <div
                    className="flex h-12 w-12 items-center justify-center overflow-hidden rounded-xl text-sm font-extrabold text-white shadow-sm"
                    style={{ backgroundColor: form.brandColor || '#1668E3' }}
                  >
                    {form.logo ? (
                      <img src={form.logo} alt="Logo" className="h-full w-full object-cover" />
                    ) : (
                      (form.name || 'CO').slice(0, 2).toUpperCase()
                    )}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-blue-200 bg-white px-3 py-1.5 text-xs font-bold text-blue-700 dark:border-slate-700 dark:bg-slate-800 dark:text-blue-400">
                      <Upload size={13} />
                      <span>Upload Logo</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={async (e) => {
                          const compressed = await compressImageFile(
                            e.target.files?.[0],
                            320,
                            0.78
                          );
                          if (compressed) {
                            setForm((p) => ({ ...p, logo: compressed }));
                          }
                        }}
                      />
                    </label>
                    {form.logo && (
                      <button
                        type="button"
                        onClick={() => setForm((p) => ({ ...p, logo: '' }))}
                        className="rounded-xl border border-red-200 bg-white px-2.5 py-1.5 text-xs font-bold text-red-600"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                </div>
                <span className="rounded-xl bg-white px-3 py-1.5 text-xs font-extrabold text-blue-700 border border-slate-200 dark:bg-slate-900 dark:border-slate-700 dark:text-blue-400">
                  {form.companyId}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
                    Company Name *
                  </label>
                  <input
                    type="text"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="e.g. Aptara"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold dark:border-slate-700 dark:bg-slate-800 dark:text-white focus:border-blue-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
                    Company Location
                  </label>
                  <input
                    type="text"
                    value={form.location}
                    onChange={(e) => setForm({ ...form, location: e.target.value })}
                    placeholder="City, Country"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-medium dark:border-slate-700 dark:bg-slate-800 dark:text-white focus:border-blue-500 focus:outline-none"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
                    Company Address
                  </label>
                  <input
                    type="text"
                    value={form.address}
                    onChange={(e) => setForm({ ...form, address: e.target.value })}
                    placeholder="Full office address"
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
                    Employment Type
                  </label>
                  <select
                    value={form.employmentType}
                    onChange={(e) => setForm({ ...form, employmentType: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  >
                    {EMPLOYMENT_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
                    Company Status
                  </label>
                  <select
                    value={form.status}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        status: e.target.value,
                        leavingDate:
                          e.target.value === 'Active' ? '' : form.leavingDate || today,
                      })
                    }
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-bold dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  >
                    <option value="Active">Active (Currently Working)</option>
                    <option value="Inactive">Inactive (Previous Company)</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
                    Joining Date
                  </label>
                  <input
                    type="date"
                    value={form.joiningDate}
                    onChange={(e) => setForm({ ...form, joiningDate: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
                    Leaving Date {form.status === 'Inactive' ? '*' : '(Optional)'}
                  </label>
                  <input
                    type="date"
                    value={form.leavingDate}
                    disabled={form.status === 'Active'}
                    onChange={(e) => setForm({ ...form, leavingDate: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>
              </div>
            </div>
          )}

          {tab === 'salary' && (
            <div className="space-y-3.5">
              <div className="rounded-2xl border border-blue-100 bg-blue-50/70 p-3.5 flex items-center justify-between dark:border-blue-900 dark:bg-blue-950/40">
                <span className="text-xs font-bold text-blue-700 dark:text-blue-300">
                  Calculated Daily Rate ({form.workingDaysPerMonth} days)
                </span>
                <span className="text-base font-extrabold text-blue-700 dark:text-blue-300">
                  {formatCurrency(form.dailySalary)} / day
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
                    Monthly Salary (₹)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={form.monthlySalary}
                    onChange={(e) => handleMonthlyChange(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-bold dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
                    Daily Salary (₹)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={form.dailySalary}
                    onChange={(e) => handleDailyChange(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-bold dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
                    Salary Type
                  </label>
                  <select
                    value={form.salaryType}
                    onChange={(e) => setForm({ ...form, salaryType: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  >
                    <option value="Monthly">Monthly</option>
                    <option value="Daily">Daily</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
                    Working Days Per Month
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="31"
                    value={form.workingDaysPerMonth}
                    onChange={(e) => {
                      const days = Math.max(1, Number(e.target.value || 26));
                      setForm((prev) => ({
                        ...prev,
                        workingDaysPerMonth: e.target.value,
                        dailySalary: Math.round(Number(prev.monthlySalary || 0) / days),
                      }));
                    }}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-bold dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
                    Salary Payment Date (Day of Month)
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="31"
                    value={form.salaryPaymentDate}
                    onChange={(e) => setForm({ ...form, salaryPaymentDate: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
                    Salary Notes
                  </label>
                  <input
                    type="text"
                    value={form.salaryNotes}
                    onChange={(e) => setForm({ ...form, salaryNotes: e.target.value })}
                    placeholder="Optional payroll notes"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-medium dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>
              </div>
            </div>
          )}

          {tab === 'docs' && (
            <div className="space-y-4">
              <div className="rounded-2xl border border-slate-200 p-3.5 space-y-3 dark:border-slate-700">
                <div className="text-xs font-extrabold uppercase tracking-wider text-blue-600 dark:text-blue-400">
                  Offer Letter Management
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
                      Offer Letter Received
                    </label>
                    <select
                      value={form.offerLetterReceived}
                      onChange={(e) =>
                        setForm({ ...form, offerLetterReceived: e.target.value })
                      }
                      className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-bold dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                    >
                      <option value="Yes">Yes</option>
                      <option value="No">No</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
                      Received Date
                    </label>
                    <input
                      type="date"
                      value={form.offerLetterDate}
                      onChange={(e) =>
                        setForm({ ...form, offerLetterDate: e.target.value })
                      }
                      className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
                      Upload Offer Letter
                    </label>
                    <label className="flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50 py-2 text-xs font-bold text-blue-700 dark:border-blue-800 dark:bg-blue-950/50 dark:text-blue-300">
                      <Upload size={14} />
                      <span className="truncate px-1">
                        {form.offerLetterFile?.name || 'Choose File'}
                      </span>
                      <input
                        type="file"
                        className="hidden"
                        onChange={(e) =>
                          readFileAsDataUrl(
                            e.target.files?.[0],
                            (fileObj) =>
                              setForm((p) => ({
                                ...p,
                                offerLetterFile: fileObj,
                                offerLetterReceived: 'Yes',
                              })),
                            setError
                          )
                        }
                      />
                    </label>
                  </div>
                </div>
                <input
                  type="text"
                  value={form.offerLetterNotes}
                  onChange={(e) => setForm({ ...form, offerLetterNotes: e.target.value })}
                  placeholder="Offer letter notes..."
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-medium dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {docFields.map((docItem) => {
                  const file = form.documents?.[docItem.key];
                  return (
                    <div
                      key={docItem.key}
                      className="flex items-center justify-between gap-2 rounded-2xl border border-slate-200 p-3 dark:border-slate-700"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-slate-800 dark:text-white">
                          {docItem.label}
                        </div>
                        <div className="truncate text-[11px] text-slate-500">
                          {file ? (
                            <span className="inline-flex items-center gap-1 text-emerald-600 font-semibold">
                              <CheckCircle2 size={12} /> {file.name}
                            </span>
                          ) : (
                            'No file uploaded'
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <label className="cursor-pointer rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-bold text-blue-600 dark:border-slate-700 dark:bg-slate-800">
                          <FileText size={14} />
                          <input
                            type="file"
                            className="hidden"
                            onChange={(e) =>
                              readFileAsDataUrl(
                                e.target.files?.[0],
                                (fileObj) =>
                                  setForm((p) => ({
                                    ...p,
                                    documents: { ...p.documents, [docItem.key]: fileObj },
                                  })),
                                setError
                              )
                            }
                          />
                        </label>
                        {file && (
                          <button
                            type="button"
                            onClick={() =>
                              setForm((p) => ({
                                ...p,
                                documents: { ...p.documents, [docItem.key]: null },
                              }))
                            }
                            className="rounded-xl border border-red-200 p-1.5 text-red-600"
                          >
                            <Trash2 size={13} />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 pt-3 dark:border-slate-800">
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
              {mode === 'edit' ? 'Update Company' : 'Save Company'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
