import React, { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2, X } from 'lucide-react';
import { BottomNav } from './components/BottomNav';
import { MobileDrawer } from './components/MobileDrawer';
import { SaaSHeader } from './components/SaaSHeader';
import { Sidebar } from './components/Sidebar';
import { getCurrentMonthKey, getTodayISO } from './utils/dateUtils';
import {
  calculateAttendanceRecord,
  calculateCompanyDashboardStats,
  deduplicateAttendance,
  formatCurrency,
  generateNextCompanyId,
  generateNextEmployeeId,
  generateNextTransactionMeta,
} from './utils/salaryCalculations';
import {
  STORAGE_KEY,
  clearAllSaaSData,
  loadSaaSState,
  loadUIState,
  resetToPreviewState,
  saveSaaSState,
  saveUIState,
} from './utils/storage';
import { DashboardView } from './views/DashboardView';

const AttendanceView = lazy(() =>
  import('./views/AttendanceView').then((m) => ({ default: m.AttendanceView }))
);
const CompaniesView = lazy(() =>
  import('./views/CompaniesView').then((m) => ({ default: m.CompaniesView }))
);
const EmployeeSalaryProfileView = lazy(() =>
  import('./views/EmployeeSalaryProfileView').then((m) => ({
    default: m.EmployeeSalaryProfileView,
  }))
);
const EmployeesView = lazy(() =>
  import('./views/EmployeesView').then((m) => ({ default: m.EmployeesView }))
);
const EmploymentHistoryView = lazy(() =>
  import('./views/EmploymentHistoryView').then((m) => ({
    default: m.EmploymentHistoryView,
  }))
);
const ReportsView = lazy(() =>
  import('./views/ReportsView').then((m) => ({ default: m.ReportsView }))
);
const SalaryManagementView = lazy(() =>
  import('./views/SalaryManagementView').then((m) => ({
    default: m.SalaryManagementView,
  }))
);
const SettingsView = lazy(() =>
  import('./views/SettingsView').then((m) => ({ default: m.SettingsView }))
);
const TransactionsView = lazy(() =>
  import('./views/TransactionsView').then((m) => ({ default: m.TransactionsView }))
);
const AttendanceFormModal = lazy(() =>
  import('./components/AttendanceFormModal').then((m) => ({
    default: m.AttendanceFormModal,
  }))
);
const CompanyFormModal = lazy(() =>
  import('./components/CompanyFormModal').then((m) => ({ default: m.CompanyFormModal }))
);
const EmployeeFormModal = lazy(() =>
  import('./components/EmployeeFormModal').then((m) => ({
    default: m.EmployeeFormModal,
  }))
);
const TransactionModal = lazy(() =>
  import('./components/TransactionModal').then((m) => ({ default: m.TransactionModal }))
);

function ViewFallback() {
  return (
    <div className="space-y-4">
      <div className="h-28 animate-pulse rounded-3xl bg-white/80 dark:bg-slate-900" />
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-24 animate-pulse rounded-2xl bg-white/80 dark:bg-slate-900" />
        ))}
      </div>
    </div>
  );
}

export function App() {
  const todayDate = getTodayISO();
  const actualCurrentMonth = getCurrentMonthKey();

  const [appState, setAppState] = useState(() => loadSaaSState());

  const initialUI = useMemo(
    () =>
      loadUIState({
        currentView: 'dashboard',
        initialReportTab: 'employee',
        selectedEmployeeId: '',
        attendanceMonthKey: actualCurrentMonth,
        dateFilter: {
          mode: 'monthly',
          year: actualCurrentMonth.slice(0, 4),
          month: actualCurrentMonth.slice(5, 7),
          date: todayDate,
          startDate: `${actualCurrentMonth}-01`,
          endDate: todayDate,
        },
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  const [currentView, setCurrentView] = useState(initialUI.currentView);
  const [initialReportTab, setInitialReportTab] = useState(initialUI.initialReportTab);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [notificationsCount, setNotificationsCount] = useState(2);

  const [dateFilter, setDateFilter] = useState(initialUI.dateFilter);
  const [selectedDashboardMonth, setSelectedDashboardMonth] = useState(actualCurrentMonth);
  const currentMonth = selectedDashboardMonth;
  const currentYear = selectedDashboardMonth.slice(0, 4);
  const [attendanceMonthKey, setAttendanceMonthKey] = useState(
    initialUI.attendanceMonthKey
  );
  const [selectedEmployeeId, setSelectedEmployeeId] = useState(
    initialUI.selectedEmployeeId
  );

  // Modals
  const [companyModal, setCompanyModal] = useState({
    isOpen: false,
    mode: 'add',
    company: null,
  });
  const [employeeModal, setEmployeeModal] = useState({
    isOpen: false,
    mode: 'add',
    employee: null,
  });
  const [attendanceModal, setAttendanceModal] = useState({
    isOpen: false,
    employeeId: '',
    date: '',
  });
  const [transactionModal, setTransactionModal] = useState({
    isOpen: false,
    mode: 'add',
    transaction: null,
    initialEmployee: null,
    initialType: 'Salary Payment',
    remainingPayable: 0,
  });

  // Toast
  const [toast, setToast] = useState(null);
  const toastTimer = useRef(null);

  const showToast = (msg) => {
    setToast(msg);
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 3400);
  };

  // Synchronous + effect-backed LocalStorage persistence
  const commitAppState = (updater) => {
    setAppState((prev) => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      const res = saveSaaSState(next);
      if (!res?.ok && res?.error) {
        window.setTimeout(() => showToast(res.error), 0);
      }
      return next;
    });
  };

  const appStateRef = useRef(appState);
  appStateRef.current = appState;

  useEffect(() => {
    saveSaaSState(appState);
  }, [appState]);

  useEffect(() => {
    const uiSnapshot = {
      currentView,
      initialReportTab,
      selectedEmployeeId,
      attendanceMonthKey,
      dateFilter,
    };
    saveUIState(uiSnapshot);
  }, [currentView, initialReportTab, selectedEmployeeId, attendanceMonthKey, dateFilter]);

  // Flush to LocalStorage on tab hide/unload and sync changes across tabs
  useEffect(() => {
    const flushNow = () => {
      saveSaaSState(appStateRef.current);
    };
    const handleStorageSync = (e) => {
      if (e.key === STORAGE_KEY && e.newValue) {
        setAppState(loadSaaSState());
      }
    };
    window.addEventListener('beforeunload', flushNow);
    window.addEventListener('pagehide', flushNow);
    window.addEventListener('storage', handleStorageSync);
    return () => {
      window.removeEventListener('beforeunload', flushNow);
      window.removeEventListener('pagehide', flushNow);
      window.removeEventListener('storage', handleStorageSync);
    };
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (appState.settings?.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [appState.settings?.theme]);

  const triggerBriefSkeleton = () => {
    setIsTransitioning(true);
    window.setTimeout(() => setIsTransitioning(false), 180);
  };

  const handleChangeDashboardMonth = (nextMonthKey) => {
    if (!nextMonthKey || !/^\d{4}-\d{2}$/.test(nextMonthKey)) return;
    setSelectedDashboardMonth(nextMonthKey);
    setDateFilter((prev) => ({
      ...prev,
      mode: 'monthly',
      year: nextMonthKey.slice(0, 4),
      month: nextMonthKey.slice(5, 7),
    }));
    triggerBriefSkeleton();
  };

  const currentCompany = useMemo(() => {
    const chosen = appState.companies.find(
      (c) => c.companyId === appState.currentCompanyId
    );
    if (chosen) return chosen;
    return (
      appState.companies.find((c) => c.status === 'Active') ||
      appState.companies[0] ||
      null
    );
  }, [appState.companies, appState.currentCompanyId]);

  // Keep Home Dashboard focused on Active company on initial/auto entry when current is missing
  useEffect(() => {
    if (!appState.currentCompanyId && appState.companies.length > 0) {
      const firstActive =
        appState.companies.find((c) => c.status === 'Active') || appState.companies[0];
      if (firstActive) {
        commitAppState((prev) => ({ ...prev, currentCompanyId: firstActive.companyId }));
      }
    }
  }, [appState.currentCompanyId, appState.companies]);

  useEffect(() => {
    if (!currentCompany) return;
    const companyEmps = appState.employees.filter(
      (e) => e.companyId === currentCompany.companyId
    );
    if (!companyEmps.some((e) => e.id === selectedEmployeeId)) {
      setSelectedEmployeeId(companyEmps[0]?.id || '');
    }
  }, [currentCompany, appState.employees, selectedEmployeeId]);

  const currentMonthStats = useMemo(
    () =>
      calculateCompanyDashboardStats({
        company: currentCompany,
        employees: appState.employees,
        attendanceRecords: appState.attendanceRecords,
        transactions: appState.transactions,
        dateFilter: {
          mode: 'monthly',
          year: currentMonth.slice(0, 4),
          month: currentMonth.slice(5, 7),
        },
        policy: appState.policy,
      }),
    [currentCompany, appState, currentMonth]
  );

  const currentYearStats = useMemo(
    () =>
      calculateCompanyDashboardStats({
        company: currentCompany,
        employees: appState.employees,
        attendanceRecords: appState.attendanceRecords,
        transactions: appState.transactions,
        dateFilter: {
          mode: 'yearly',
          year: currentYear,
        },
        policy: appState.policy,
      }),
    [currentCompany, appState, currentYear]
  );

  const dashboardStats = currentMonthStats;

  const nextCompanyId = useMemo(
    () => generateNextCompanyId(appState.companies, appState.counters?.company),
    [appState.companies, appState.counters?.company]
  );

  const nextEmployeeId = useMemo(
    () => generateNextEmployeeId(appState.employees, appState.counters?.employee),
    [appState.employees, appState.counters?.employee]
  );

  const navigate = (view, empId, reportTab) => {
    if (empId) setSelectedEmployeeId(empId);
    if (reportTab) setInitialReportTab(reportTab);
    if (view === 'dashboard' && currentCompany?.status === 'Inactive') {
      const firstActive = appState.companies.find((c) => c.status === 'Active');
      if (firstActive) {
        commitAppState((prev) => ({ ...prev, currentCompanyId: firstActive.companyId }));
      }
    }
    setCurrentView(view);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Company Switcher & CRUD
  const handleSelectCompany = (companyId) => {
    triggerBriefSkeleton();
    commitAppState((prev) => ({ ...prev, currentCompanyId: companyId }));
    const comp = appState.companies.find((c) => c.companyId === companyId);
    if (comp) showToast(`Switched workspace to ${comp.name} (${comp.status})`);
  };

  const handleSaveCompany = (formData) => {
    commitAppState((prev) => {
      const exists = prev.companies.some((c) => c.companyId === formData.companyId);
      if (exists) {
        return {
          ...prev,
          companies: prev.companies.map((c) =>
            c.companyId === formData.companyId ? formData : c
          ),
        };
      }
      return {
        ...prev,
        companies: [...prev.companies, formData],
        currentCompanyId: formData.companyId,
        counters: {
          ...prev.counters,
          company: prev.counters.company + 1,
        },
      };
    });
    setCompanyModal({ isOpen: false, mode: 'add', company: null });
    showToast(
      companyModal.mode === 'edit'
        ? `Updated ${formData.name}`
        : `Created & switched to ${formData.name}`
    );
  };

  const handleLeaveCompany = (companyId, leavingDate) => {
    commitAppState((prev) => ({
      ...prev,
      companies: prev.companies.map((c) =>
        c.companyId === companyId
          ? { ...c, status: 'Inactive', leavingDate }
          : c
      ),
    }));
    showToast('Company marked Inactive — all historical records preserved');
  };

  const handleReactivateCompany = (companyId) => {
    commitAppState((prev) => ({
      ...prev,
      companies: prev.companies.map((c) =>
        c.companyId === companyId ? { ...c, status: 'Active', leavingDate: '' } : c
      ),
      currentCompanyId: companyId,
    }));
    showToast('Company reactivated and selected');
  };

  const handleDeleteCompany = (companyId) => {
    const target = appState.companies.find((c) => c.companyId === companyId);
    commitAppState((prev) => {
      const remainingCompanies = prev.companies.filter(
        (c) => c.companyId !== companyId
      );
      const nextCompany =
        prev.currentCompanyId === companyId
          ? remainingCompanies.find((c) => c.status === 'Active')?.companyId ||
            remainingCompanies[0]?.companyId ||
            ''
          : prev.currentCompanyId;

      return {
        ...prev,
        companies: remainingCompanies,
        currentCompanyId: nextCompany,
        employees: prev.employees.filter((e) => e.companyId !== companyId),
        attendanceRecords: prev.attendanceRecords.filter(
          (r) => r.companyId !== companyId
        ),
        transactions: prev.transactions.filter((t) => t.companyId !== companyId),
      };
    });
    showToast(`Deleted company ${target?.name || companyId}`);
  };

  // Employee CRUD
  const handleSaveEmployee = (formData) => {
    commitAppState((prev) => {
      if (employeeModal.mode === 'edit' && employeeModal.employee) {
        return {
          ...prev,
          employees: prev.employees.map((emp) => {
            if (emp.id !== formData.id) return emp;
            const baseHistory = Array.isArray(emp.rateHistory)
              ? [...emp.rateHistory]
              : [{ effectiveDate: emp.joiningDate || todayDate, rate: emp.dailyRate }];

            let nextHistory = baseHistory;
            if (Number(formData.dailyRate) !== Number(emp.dailyRate)) {
              if (formData.rateApplyScope === 'all') {
                nextHistory = [
                  {
                    effectiveDate: formData.joiningDate || todayDate,
                    rate: Number(formData.dailyRate),
                  },
                ];
              } else {
                const effDate = formData.rateEffectiveDate || todayDate;
                nextHistory = [
                  ...baseHistory.filter((h) => h.effectiveDate !== effDate),
                  { effectiveDate: effDate, rate: Number(formData.dailyRate) },
                ].sort((a, b) => a.effectiveDate.localeCompare(b.effectiveDate));
              }
            }

            return {
              ...emp,
              ...formData,
              employeeId: formData.id,
              rateHistory: nextHistory,
            };
          }),
        };
      }

      const newEmp = {
        ...formData,
        employeeId: formData.id,
        rateHistory: [
          {
            effectiveDate: formData.joiningDate || todayDate,
            rate: Number(formData.dailyRate),
          },
        ],
        avatarBg: '#E6EFFD',
        avatarSkin: '#E8B89A',
        avatarHair: '#1E2430',
        avatarShirt: '#1D4ED8',
      };

      return {
        ...prev,
        employees: [...prev.employees, newEmp],
        counters: { ...prev.counters, employee: prev.counters.employee + 1 },
      };
    });
    setSelectedEmployeeId(formData.id);
    setEmployeeModal({ isOpen: false, mode: 'add', employee: null });
    showToast(
      employeeModal.mode === 'edit'
        ? `Updated ${formData.name}`
        : `Created employee ${formData.name} (${formData.id})`
    );
  };

  const handleToggleEmployeeStatus = (employeeId, nextStatus) => {
    commitAppState((prev) => ({
      ...prev,
      employees: prev.employees.map((e) =>
        e.id === employeeId ? { ...e, status: nextStatus } : e
      ),
    }));
    showToast(`Employee ${employeeId} marked ${nextStatus}`);
  };

  const handleDeleteEmployee = (employeeId) => {
    commitAppState((prev) => ({
      ...prev,
      employees: prev.employees.filter((e) => e.id !== employeeId),
      attendanceRecords: prev.attendanceRecords.filter(
        (r) => r.employeeId !== employeeId
      ),
      transactions: prev.transactions.filter((t) => t.employeeId !== employeeId),
    }));
    showToast(`Deleted employee ${employeeId}`);
  };

  // Attendance Actions (Guarded for Active Company & Active Employee)
  const handleSaveAttendance = (payload) => {
    const comp = appState.companies.find((c) => c.companyId === payload.companyId);
    const emp = appState.employees.find((e) => e.id === payload.employeeId);
    const companyId = emp?.companyId || payload.companyId;
    const key = `${companyId}_${payload.employeeId}_${payload.date}`;
    const existed = appState.attendanceRecords.some((r) => r.id === key);

    if (comp?.status === 'Inactive') {
      showToast('Cannot mark attendance on an Inactive company');
      return;
    }
    if (emp?.status === 'Inactive' && !existed) {
      showToast('Cannot mark new attendance for an Inactive employee');
      return;
    }

    const nowIso = new Date().toISOString();
    const normalizedPayload = { ...payload, companyId };
    const calc = emp
      ? calculateAttendanceRecord(normalizedPayload, emp, appState.policy)
      : { earnedAmount: 0 };

    commitAppState((prev) => {
      const existing = prev.attendanceRecords.find((r) => r.id === key);
      return {
        ...prev,
        currentCompanyId: companyId,
        attendanceRecords: deduplicateAttendance([
          ...prev.attendanceRecords,
          {
            ...normalizedPayload,
            id: key,
            attendanceId: key,
            createdAt: existing?.createdAt || nowIso,
            updatedAt: nowIso,
          },
        ]),
      };
    });

    setAttendanceModal({ isOpen: false, employeeId: '', date: '' });
    showToast(
      existed
        ? `Updated ${emp?.name || payload.employeeId} (${payload.status})`
        : `Marked ${payload.status} for ${emp?.name || payload.employeeId} • +${formatCurrency(
            calc.earnedAmount
          )}`
    );
  };

  const handleBulkMark = (entries) => {
    if (currentCompany?.status === 'Inactive') {
      showToast('Bulk attendance disabled on Inactive company');
      return;
    }
    const nowIso = new Date().toISOString();
    commitAppState((prev) => ({
      ...prev,
      attendanceRecords: deduplicateAttendance([
        ...prev.attendanceRecords,
        ...entries.map((entry) => ({
          ...entry,
          id: `${entry.companyId}_${entry.employeeId}_${entry.date}`,
          attendanceId: `${entry.companyId}_${entry.employeeId}_${entry.date}`,
          checkIn:
            entry.status === 'Present' || entry.status === 'Half Day' ? '09:15 AM' : '',
          checkOut:
            entry.status === 'Present'
              ? '06:00 PM'
              : entry.status === 'Half Day'
              ? '01:30 PM'
              : '',
          createdAt: nowIso,
          updatedAt: nowIso,
        })),
      ]),
    }));
    showToast(`Saved bulk attendance for ${entries.length} employees`);
  };

  const handleDeleteAttendance = (recordId) => {
    commitAppState((prev) => ({
      ...prev,
      attendanceRecords: prev.attendanceRecords.filter((r) => r.id !== recordId),
    }));
    setAttendanceModal({ isOpen: false, employeeId: '', date: '' });
    showToast('Deleted attendance & recalculated payroll');
  };

  // Transactions & Payments (Duplicate Guard)
  const handleSaveTransaction = (payload) => {
    if (transactionModal.mode === 'edit' && payload.transactionId) {
      commitAppState((prev) => ({
        ...prev,
        transactions: prev.transactions.map((t) =>
          t.transactionId === payload.transactionId ? payload : t
        ),
      }));
      setTransactionModal({
        isOpen: false,
        mode: 'add',
        transaction: null,
        initialEmployee: null,
        initialType: 'Salary Payment',
        remainingPayable: 0,
      });
      showToast(`Updated ${payload.transactionNumber}`);
      return;
    }

    const duplicate = appState.transactions.some(
      (t) =>
        t.companyId === payload.companyId &&
        t.employeeId === payload.employeeId &&
        t.date === payload.date &&
        t.type === payload.type &&
        Number(t.amount) === Number(payload.amount)
    );

    if (duplicate) {
      showToast('Duplicate payment prevented: identical transaction already exists today');
      return;
    }

    const meta = generateNextTransactionMeta(
      appState.transactions,
      appState.counters?.transaction,
      payload.date.slice(0, 4)
    );

    const newTx = {
      ...payload,
      transactionId: meta.transactionId,
      transactionNumber: meta.transactionNumber,
    };

    commitAppState((prev) => ({
      ...prev,
      transactions: [...prev.transactions, newTx],
      counters: { ...prev.counters, transaction: meta.nextCounter },
    }));
    setTransactionModal({
      isOpen: false,
      mode: 'add',
      transaction: null,
      initialEmployee: null,
      initialType: 'Salary Payment',
      remainingPayable: 0,
    });
    showToast(`Recorded ${newTx.transactionNumber} (${formatCurrency(newTx.amount)})`);
  };

  const handleDeleteTransaction = (transactionId) => {
    commitAppState((prev) => ({
      ...prev,
      transactions: prev.transactions.filter((t) => t.transactionId !== transactionId),
    }));
    showToast('Deleted transaction & recalculated balances');
  };

  const openMarkModalSafe = (empId, dt) => {
    if (!currentCompany) {
      setCompanyModal({ isOpen: true, mode: 'add', company: null });
      return;
    }
    if (currentCompany.status === 'Inactive') {
      showToast(`${currentCompany.name} is Inactive — attendance marking disabled`);
      return;
    }
    const activeEmps = appState.employees.filter(
      (e) => e.companyId === currentCompany.companyId && e.status === 'Active'
    );
    if (activeEmps.length === 0) {
      setEmployeeModal({ isOpen: true, mode: 'add', employee: null });
      showToast('Add an Active employee first to mark attendance');
      return;
    }
    setAttendanceModal({
      isOpen: true,
      employeeId: empId || activeEmps[0].id,
      date: dt || todayDate,
    });
  };

  return (
    <div className="min-h-[100dvh] bg-[#F4F7FC] dark:bg-slate-950 flex overflow-x-clip transition-colors">
      <div className="flex w-full min-w-0">
        <Sidebar
          currentView={currentView}
          currentCompany={currentCompany}
          stats={dashboardStats}
          onNavigate={(view) => navigate(view)}
        />

        <div className="flex-1 min-w-0 flex flex-col">
        <SaaSHeader
          companies={appState.companies}
          currentCompany={currentCompany}
          dateFilter={dateFilter}
          theme={appState.settings?.theme || 'light'}
          notificationsCount={notificationsCount}
          onSelectCompany={handleSelectCompany}
          onAddNewCompany={() =>
            setCompanyModal({ isOpen: true, mode: 'add', company: null })
          }
          onToggleTheme={() =>
            commitAppState((prev) => ({
              ...prev,
              settings: {
                ...prev.settings,
                theme: prev.settings?.theme === 'dark' ? 'light' : 'dark',
              },
            }))
          }
          onOpenMobileMenu={() => setMobileDrawerOpen(true)}
          onNavigate={navigate}
          onClearNotifications={() => setNotificationsCount(0)}
        />

        {toast && (
          <div className="fixed bottom-24 left-4 right-4 lg:bottom-auto lg:top-20 lg:left-auto lg:right-6 lg:max-w-md z-50 flex items-center justify-between gap-3 rounded-2xl bg-slate-900 px-4 py-3 text-xs sm:text-sm font-semibold text-white shadow-xl dark:bg-blue-600">
            <span className="flex items-center gap-2">
              <CheckCircle2 size={16} className="text-emerald-400 shrink-0" />
              <span>{toast}</span>
            </span>
            <button type="button" onClick={() => setToast(null)}>
              <X size={15} />
            </button>
          </div>
        )}

        <main className="mx-auto w-full max-w-7xl flex-1 px-3.5 pt-4 pb-32 sm:px-6 sm:pt-6 lg:px-8 lg:pb-12">
          <Suspense fallback={<ViewFallback />}>
            <div>
              {currentView === 'dashboard' && (
                <DashboardView
                  companies={appState.companies}
                  currentCompany={currentCompany}
                  currentMonthStats={currentMonthStats}
                  currentYearStats={currentYearStats}
                  employees={appState.employees}
                  attendanceRecords={appState.attendanceRecords}
                  currentMonthKey={currentMonth}
                  actualCurrentMonthKey={actualCurrentMonth}
                  currentYear={currentYear}
                  todayDate={todayDate}
                  policy={appState.policy}
                  isTransitioning={isTransitioning}
                  onSelectCompany={handleSelectCompany}
                  onChangeDashboardMonth={handleChangeDashboardMonth}
                  onQuickMark={(empId, dt, st) =>
                    handleSaveAttendance({
                      companyId: currentCompany.companyId,
                      employeeId: empId,
                      date: dt,
                      status: st,
                      checkIn: st === 'Present' || st === 'Half Day' ? '09:15 AM' : '',
                      checkOut:
                        st === 'Present'
                          ? '06:00 PM'
                          : st === 'Half Day'
                          ? '01:30 PM'
                          : '',
                    })
                  }
                  onOpenMarkModal={openMarkModalSafe}
                  onOpenAddEmployee={() =>
                    setEmployeeModal({ isOpen: true, mode: 'add', employee: null })
                  }
                  onOpenAddCompany={() =>
                    setCompanyModal({ isOpen: true, mode: 'add', company: null })
                  }
                  onNavigate={navigate}
                />
              )}

              {currentView === 'companies' && (
                <CompaniesView
                  companies={appState.companies}
                  currentCompany={currentCompany}
                  employees={appState.employees}
                  attendanceRecords={appState.attendanceRecords}
                  transactions={appState.transactions}
                  dateFilter={dateFilter}
                  policy={appState.policy}
                  onChangeFilter={setDateFilter}
                  onSelectCompany={handleSelectCompany}
                  onOpenAddCompany={() =>
                    setCompanyModal({ isOpen: true, mode: 'add', company: null })
                  }
                  onOpenEditCompany={(comp) =>
                    setCompanyModal({ isOpen: true, mode: 'edit', company: comp })
                  }
                  onLeaveCompany={handleLeaveCompany}
                  onReactivateCompany={handleReactivateCompany}
                  onDeleteCompany={handleDeleteCompany}
                />
              )}

              {currentView === 'employees' && (
                <EmployeesView
                  currentCompany={currentCompany}
                  employees={appState.employees}
                  attendanceRecords={appState.attendanceRecords}
                  transactions={appState.transactions}
                  monthKey={`${dateFilter.year}-${dateFilter.month}`}
                  policy={appState.policy}
                  onOpenAdd={() =>
                    setEmployeeModal({ isOpen: true, mode: 'add', employee: null })
                  }
                  onOpenEdit={(emp) =>
                    setEmployeeModal({ isOpen: true, mode: 'edit', employee: emp })
                  }
                  onToggleEmployeeStatus={handleToggleEmployeeStatus}
                  onDeleteEmployee={handleDeleteEmployee}
                  onViewProfile={(empId) => navigate('profile', empId)}
                />
              )}

              {currentView === 'profile' && (
                <EmployeeSalaryProfileView
                  currentCompany={currentCompany}
                  employees={appState.employees}
                  selectedEmployeeId={selectedEmployeeId}
                  onSelectEmployeeId={setSelectedEmployeeId}
                  attendanceRecords={appState.attendanceRecords}
                  transactions={appState.transactions}
                  monthKey={attendanceMonthKey}
                  onChangeMonth={setAttendanceMonthKey}
                  todayDate={todayDate}
                  policy={appState.policy}
                  onBack={() => navigate('employees')}
                  onOpenAddEmployee={() =>
                    setEmployeeModal({ isOpen: true, mode: 'add', employee: null })
                  }
                  onEditEmployee={(emp) =>
                    setEmployeeModal({ isOpen: true, mode: 'edit', employee: emp })
                  }
                  onOpenMarkModal={openMarkModalSafe}
                  onDeleteAttendance={handleDeleteAttendance}
                  onOpenPaymentModal={(emp, remaining) =>
                    setTransactionModal({
                      isOpen: true,
                      mode: 'add',
                      transaction: null,
                      initialEmployee: emp,
                      initialType: 'Salary Payment',
                      remainingPayable: remaining,
                    })
                  }
                  onDeleteTransaction={handleDeleteTransaction}
                />
              )}

              {currentView === 'attendance' && (
                <AttendanceView
                  currentCompany={currentCompany}
                  employees={appState.employees}
                  attendanceRecords={appState.attendanceRecords}
                  transactions={appState.transactions}
                  selectedEmployeeId={selectedEmployeeId}
                  onSelectEmployeeId={setSelectedEmployeeId}
                  monthKey={attendanceMonthKey}
                  onChangeMonth={setAttendanceMonthKey}
                  todayDate={todayDate}
                  policy={appState.policy}
                  onQuickMark={(empId, dt, st) =>
                    handleSaveAttendance({
                      companyId: currentCompany.companyId,
                      employeeId: empId,
                      date: dt,
                      status: st,
                      checkIn: st === 'Present' || st === 'Half Day' ? '09:15 AM' : '',
                      checkOut:
                        st === 'Present'
                          ? '06:00 PM'
                          : st === 'Half Day'
                          ? '01:30 PM'
                          : '',
                    })
                  }
                  onBulkMark={handleBulkMark}
                  onOpenMarkModal={openMarkModalSafe}
                  onDeleteAttendance={handleDeleteAttendance}
                />
              )}

              {currentView === 'salary' && (
                <SalaryManagementView
                  currentCompany={currentCompany}
                  employees={appState.employees}
                  attendanceRecords={appState.attendanceRecords}
                  transactions={appState.transactions}
                  dateFilter={dateFilter}
                  policy={appState.policy}
                  onChangeFilter={setDateFilter}
                  onOpenPaymentModal={(emp, remaining) =>
                    setTransactionModal({
                      isOpen: true,
                      mode: 'add',
                      transaction: null,
                      initialEmployee: emp,
                      initialType: 'Salary Payment',
                      remainingPayable: remaining,
                    })
                  }
                  onOpenExpenseModal={() =>
                    setTransactionModal({
                      isOpen: true,
                      mode: 'add',
                      transaction: null,
                      initialEmployee: null,
                      initialType: 'Monthly Expense',
                      remainingPayable: 0,
                    })
                  }
                  onOpenProfile={(empId) => navigate('profile', empId)}
                />
              )}

              {currentView === 'transactions' && (
                <TransactionsView
                  companies={appState.companies}
                  currentCompany={currentCompany}
                  employees={appState.employees}
                  transactions={appState.transactions}
                  onOpenAddTransaction={() =>
                    setTransactionModal({
                      isOpen: true,
                      mode: 'add',
                      transaction: null,
                      initialEmployee: null,
                      initialType: 'Salary Payment',
                      remainingPayable: 0,
                    })
                  }
                  onOpenEditTransaction={(tx) =>
                    setTransactionModal({
                      isOpen: true,
                      mode: 'edit',
                      transaction: tx,
                      initialEmployee: null,
                      initialType: tx.type,
                      remainingPayable: 0,
                    })
                  }
                  onDeleteTransaction={handleDeleteTransaction}
                />
              )}

              {currentView === 'history' && (
                <EmploymentHistoryView
                  companies={appState.companies}
                  onSelectCompany={handleSelectCompany}
                  onNavigate={navigate}
                />
              )}

              {currentView === 'reports' && (
                <ReportsView
                  companies={appState.companies}
                  currentCompany={currentCompany}
                  employees={appState.employees}
                  attendanceRecords={appState.attendanceRecords}
                  transactions={appState.transactions}
                  dateFilter={dateFilter}
                  todayDate={todayDate}
                  policy={appState.policy}
                  settings={appState.settings}
                  initialReportType={initialReportTab}
                  onChangeFilter={setDateFilter}
                  onOpenProfile={(empId) => navigate('profile', empId)}
                  onOpenMarkModal={openMarkModalSafe}
                  onNotify={showToast}
                />
              )}

              {currentView === 'settings' && (
                <SettingsView
                  theme={appState.settings?.theme || 'light'}
                  policy={appState.policy}
                  settings={appState.settings}
                  onToggleTheme={() =>
                    commitAppState((prev) => ({
                      ...prev,
                      settings: {
                        ...prev.settings,
                        theme: prev.settings?.theme === 'dark' ? 'light' : 'dark',
                      },
                    }))
                  }
                  onUpdatePolicy={(key, val) => {
                    commitAppState((prev) => ({
                      ...prev,
                      policy: { ...prev.policy, [key]: val },
                    }));
                    showToast('Updated salary policy & recalculated totals');
                  }}
                  onUpdateSettings={(partial) => {
                    commitAppState((prev) => ({
                      ...prev,
                      settings: { ...prev.settings, ...partial },
                    }));
                    showToast('Saved integration settings');
                  }}
                  onResetPreview={() => {
                    const preview = resetToPreviewState();
                    setAppState(preview);
                    showToast('Loaded multi-company preview data');
                  }}
                  onClearAllData={() => {
                    const empty = clearAllSaaSData();
                    setAppState(empty);
                    showToast('Cleared all data');
                  }}
                />
              )}
            </div>
          </Suspense>
        </main>

        <BottomNav currentView={currentView} onNavigate={(view) => navigate(view)} />
        </div>
      </div>

      <MobileDrawer
        isOpen={mobileDrawerOpen}
        currentView={currentView}
        onNavigate={(view) => navigate(view)}
        onClose={() => setMobileDrawerOpen(false)}
      />

      <Suspense fallback={null}>
        {companyModal.isOpen && (
          <CompanyFormModal
            isOpen={companyModal.isOpen}
            mode={companyModal.mode}
            company={companyModal.company}
            generatedCompanyId={nextCompanyId}
            onClose={() => setCompanyModal({ isOpen: false, mode: 'add', company: null })}
            onSave={handleSaveCompany}
          />
        )}

        {employeeModal.isOpen && (
          <EmployeeFormModal
            isOpen={employeeModal.isOpen}
            mode={employeeModal.mode}
            employee={employeeModal.employee}
            currentCompany={currentCompany}
            generatedId={nextEmployeeId}
            onClose={() => setEmployeeModal({ isOpen: false, mode: 'add', employee: null })}
            onSave={handleSaveEmployee}
          />
        )}

        {attendanceModal.isOpen && (
          <AttendanceFormModal
            isOpen={attendanceModal.isOpen}
            company={currentCompany}
            employees={appState.employees}
            existingRecords={appState.attendanceRecords}
            initialEmployeeId={attendanceModal.employeeId}
            initialDate={attendanceModal.date}
            onClose={() => setAttendanceModal({ isOpen: false, employeeId: '', date: '' })}
            onSave={handleSaveAttendance}
            onDelete={handleDeleteAttendance}
          />
        )}

        {transactionModal.isOpen && (
          <TransactionModal
            isOpen={transactionModal.isOpen}
            mode={transactionModal.mode}
            transaction={transactionModal.transaction}
            company={currentCompany}
            employees={appState.employees}
            initialEmployee={transactionModal.initialEmployee}
            initialType={transactionModal.initialType}
            remainingPayable={transactionModal.remainingPayable}
            onClose={() =>
              setTransactionModal({
                isOpen: false,
                mode: 'add',
                transaction: null,
                initialEmployee: null,
                initialType: 'Salary Payment',
                remainingPayable: 0,
              })
            }
            onSave={handleSaveTransaction}
          />
        )}
      </Suspense>
    </div>
  );
}

export default App;
