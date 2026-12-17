import React, { useMemo } from 'react';
import { Award, Building2, Calendar, FileCheck2 } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CompanyLogo } from '../components/CompanySwitcher';
import {
  calculateDurationFromDates,
  calculateTotalMergedExperience,
  formatDisplayDate,
  getTodayISO,
} from '../utils/dateUtils';
import { formatCurrency } from '../utils/salaryCalculations';

export function EmploymentHistoryView({ companies, onSelectCompany, onNavigate }) {
  const today = getTodayISO();

  const sortedCompanies = useMemo(
    () =>
      companies
        .slice()
        .sort((a, b) => (b.joiningDate || '').localeCompare(a.joiningDate || '')),
    [companies]
  );

  const totalExperience = useMemo(
    () => calculateTotalMergedExperience(companies),
    [companies]
  );

  const chartData = useMemo(
    () =>
      sortedCompanies
        .slice()
        .reverse()
        .map((c) => {
          const dur = calculateDurationFromDates(
            c.joiningDate,
            c.status === 'Inactive' ? c.leavingDate || today : today
          );
          return {
            name: c.name,
            monthlySalary: Number(c.monthlySalary || 0),
            months: Math.max(1, dur.years * 12 + dur.months),
          };
        }),
    [sortedCompanies, today]
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Employment History Timeline
          </h1>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Chronological career timeline (non-overlapping overall experience)
          </p>
        </div>

        <div className="flex items-center gap-3 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-700 px-4 py-3 text-white shadow-lg shadow-blue-600/20">
          <Award size={22} />
          <div>
            <div className="text-[10.5px] font-bold uppercase tracking-wider text-blue-100">
              Total Career Experience
            </div>
            <div className="text-base sm:text-lg font-extrabold">
              {totalExperience.formatted}
            </div>
          </div>
        </div>
      </div>

      {/* Recharts Employment History Overview */}
      <div className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <h2 className="mb-4 text-sm sm:text-base font-extrabold text-slate-900 dark:text-white">
          Employment History Salary Progression
        </h2>
        <div className="h-60 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
              <XAxis dataKey="name" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip formatter={(val) => formatCurrency(val)} />
              <Bar
                dataKey="monthlySalary"
                name="Monthly Salary"
                fill="#2563EB"
                radius={[6, 6, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Chronological Timeline */}
      <div className="relative space-y-4 pl-6 before:absolute before:bottom-2 before:left-2.5 before:top-2 before:w-0.5 before:bg-blue-200 dark:before:bg-slate-700">
        {sortedCompanies.map((comp) => {
          const duration = calculateDurationFromDates(
            comp.joiningDate,
            comp.status === 'Inactive' ? comp.leavingDate || today : today
          );

          return (
            <div
              key={comp.companyId}
              onClick={() => {
                onSelectCompany(comp.companyId);
                onNavigate('companies');
              }}
              className="relative cursor-pointer rounded-3xl border border-slate-200/80 bg-white p-5 shadow-xs transition hover:border-blue-300 hover:shadow-md dark:border-slate-800 dark:bg-slate-900"
            >
              <span
                className={`absolute -left-[22px] top-6 h-4 w-4 rounded-full border-2 border-white shadow-sm ${
                  comp.status === 'Active' ? 'bg-emerald-500' : 'bg-slate-400'
                }`}
              />

              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <CompanyLogo company={comp} size={46} />
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white">
                        {comp.name}
                      </h3>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10.5px] font-bold ${
                          comp.status === 'Active'
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                        }`}
                      >
                        {comp.status}
                      </span>
                    </div>
                    <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                      {comp.designation} • {comp.department} ({comp.employmentType})
                    </div>
                  </div>
                </div>

                <div className="text-right">
                  <div className="text-base font-extrabold text-blue-600">
                    {formatCurrency(comp.monthlySalary)}/mo
                  </div>
                  <div className="text-xs font-bold text-slate-500">
                    Duration: {duration.formatted}
                  </div>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-2.5 rounded-2xl bg-slate-50 p-3 text-xs dark:bg-slate-800/70">
                <div className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
                  <Calendar size={14} className="text-blue-600" />
                  <span>
                    <strong>Joined:</strong> {formatDisplayDate(comp.joiningDate)}
                  </span>
                </div>
                <div className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
                  <Building2 size={14} className="text-indigo-600" />
                  <span>
                    <strong>Left:</strong>{' '}
                    {comp.status === 'Inactive' && comp.leavingDate
                      ? formatDisplayDate(comp.leavingDate)
                      : 'Currently Working'}
                  </span>
                </div>
                <div className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
                  <FileCheck2 size={14} className="text-emerald-600" />
                  <span>
                    <strong>Offer Letter:</strong> {comp.offerLetterReceived || 'No'}
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
