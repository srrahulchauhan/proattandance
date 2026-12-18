import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Building2, Check, ChevronDown, Plus } from 'lucide-react';

export function CompanyLogo({ company, size = 34 }) {
  if (company?.logo) {
    return (
      <img
        src={company.logo}
        alt={company.name}
        style={{ width: size, height: size }}
        className="shrink-0 rounded-xl object-cover ring-1 ring-slate-200 dark:ring-slate-700"
      />
    );
  }
  const initials = (company?.name || 'CO')
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() || '')
    .join('');

  return (
    <div
      style={{
        width: size,
        height: size,
        background: company?.brandColor || '#1668E3',
      }}
      className="flex shrink-0 items-center justify-center rounded-xl text-xs font-extrabold text-white shadow-sm"
    >
      {initials || <Building2 size={15} />}
    </div>
  );
}

export function CompanySwitcher({
  companies,
  currentCompany,
  onSelectCompany,
  onAddNewCompany,
}) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);

  useEffect(() => {
    const handleOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  return (
    <div className="relative min-w-0" ref={containerRef}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex h-9 sm:h-10 max-w-[185px] sm:max-w-[250px] items-center gap-1.5 sm:gap-2 rounded-xl border border-slate-200/90 bg-white px-2 py-1 sm:px-2.5 shadow-2xs transition hover:border-blue-300 dark:border-slate-700 dark:bg-slate-800 dark:hover:border-blue-500 active:scale-[0.98]"
      >
        <CompanyLogo company={currentCompany} size={24} />
        <div className="min-w-0 text-left">
          <div className="hidden sm:block text-[9px] font-bold uppercase leading-none tracking-wider text-slate-400 dark:text-slate-400">
            Current Company
          </div>
          <div className="flex items-center gap-1 sm:mt-0.5">
            <span className="max-w-[82px] sm:max-w-[132px] truncate text-xs font-extrabold leading-tight text-slate-900 dark:text-white">
              {currentCompany?.name || 'Select Company'}
            </span>
            {currentCompany && (
              <span
                className={`shrink-0 rounded-full px-1.5 py-0.5 text-[8.5px] sm:text-[9px] font-extrabold leading-none ${
                  currentCompany.status === 'Active'
                    ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300'
                    : 'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300'
                }`}
              >
                {currentCompany.status}
              </span>
            )}
          </div>
        </div>
        <ChevronDown
          size={14}
          className={`shrink-0 text-slate-400 transition-transform duration-200 ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.97 }}
            transition={{ duration: 0.16 }}
            className="absolute left-0 mt-2 w-[min(86vw,18rem)] sm:w-72 z-50 overflow-hidden rounded-2xl border border-slate-200 bg-white p-2 shadow-2xl dark:border-slate-700 dark:bg-slate-800"
          >
            <div className="px-2.5 py-1.5 text-[10.5px] font-extrabold uppercase tracking-wider text-slate-400">
              Switch Company Workspace
            </div>
            <div className="max-h-64 space-y-1 overflow-y-auto">
              {companies.map((comp) => {
                const selected = comp.companyId === currentCompany?.companyId;
                return (
                  <button
                    key={comp.companyId}
                    type="button"
                    onClick={() => {
                      onSelectCompany(comp.companyId);
                      setOpen(false);
                    }}
                    className={`flex w-full items-center justify-between gap-2.5 rounded-xl px-2.5 py-2 text-left transition ${
                      selected
                        ? 'bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300'
                        : 'hover:bg-slate-50 dark:hover:bg-slate-700/60'
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <CompanyLogo company={comp} size={32} />
                      <div className="min-w-0">
                        <div className="truncate text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
                          {comp.name}
                        </div>
                        <div className="truncate text-[11px] font-medium text-slate-500 dark:text-slate-400">
                          {comp.designation || comp.location || comp.companyId}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          comp.status === 'Active'
                            ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300'
                            : 'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300'
                        }`}
                      >
                        {comp.status}
                      </span>
                      {selected && <Check size={15} className="text-blue-600" />}
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="mt-2 border-t border-slate-100 pt-2 dark:border-slate-700">
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  onAddNewCompany();
                }}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-500 to-indigo-600 py-2 text-xs font-extrabold text-white shadow-sm hover:brightness-105"
              >
                <Plus size={15} />
                <span>Add New Company</span>
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
