import React, { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import { AlertCircle, CheckCircle2, X } from 'lucide-react';
import { BottomNav } from './components/BottomNav';
import { MobileDrawer } from './components/MobileDrawer';
import { SaaSHeader } from './components/SaaSHeader';
import { Sidebar } from './components/Sidebar';
import {
  formatMonthLabel,
  formatTime12h,
  getCurrentMonthKey,
  getTodayISO,
  shiftMonth,
} from './utils/dateUtils';
import {
  exportEmployeeShiftReportExcel,
  exportShiftHistoryExcel,
} from './utils/exportReports';
import {
  calculateAttendanceRecord,
  calculateCompanyDashboardStats,
  deduplicateAttendance,
  formatCurrency,
  generateNextCompanyId,
  generateNextEmployeeId,
  generateNextTransactionMeta,
  getEffectiveDailyRate,
} from './utils/salaryCalculations';
import {
  buildEmployeeShiftAssignment,
  createShiftSnapshot,
  evaluateAttendanceAgainstShift,
  formatShiftTimingLabel,
  generateNextShiftId,
  getActiveShiftForCompany,
  getEffectiveShiftForEmployee,
  previewOrRecalculateMonthShift,
} from './utils/shiftUtils';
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
const ShiftsView = lazy(() =>
  import('./views/ShiftsView').then((m) => ({ default: m.ShiftsView }))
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
const ShiftFormModal = lazy(() =>
  import('./components/ShiftFormModal').then((m) => ({
    default: m.ShiftFormModal,
  }))
);
const EmployeeShiftModal = lazy(() =>
  import('./components/EmployeeShiftModal').then((m) => ({
    default: m.EmployeeShiftModal,
  }))
);
const CompleteShiftUpdateModal = lazy(() =>
  import('./components/CompleteShiftUpdateModal').then((m) => ({
    default: m.CompleteShiftUpdateModal,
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
  const [initialProfileTab, setInitialProfileTab] = useState('ledger');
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
  const [shiftModal, setShiftModal] = useState({
    isOpen: false,
    mode: 'add',
    shift: null,
  });
  const [employeeShiftModal, setEmployeeShiftModal] = useState({
    isOpen: false,
    employee: null,
    mode: 'edit',
  });
  const [monthShiftUpdateModal, setMonthShiftUpdateModal] = useState({
    isOpen: false,
    employeeId: '',
    monthKey: '',
  });

  // Toast
  const [toast, setToast] = useState(null);
  const toastTimer = useRef(null);

  const showToast = (msg, tone = 'success') => {
    setToast({ msg, tone });
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), tone === 'warning' ? 4800 : 3600);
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

  const shiftsList = appState.shifts || [];
  const activeShift = useMemo(
    () =>
      getActiveShiftForCompany(
        shiftsList,
        currentCompany?.companyId || '',
        appState.activeShiftId || ''
      ),
    [shiftsList, currentCompany?.companyId, appState.activeShiftId]
  );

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
        fallbackShift: activeShift,
        shifts: shiftsList,
        activeShiftId: appState.activeShiftId || '',
      }),
    [currentCompany, appState, currentMonth, activeShift, shiftsList]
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
        fallbackShift: activeShift,
        shifts: shiftsList,
        activeShiftId: appState.activeShiftId || '',
      }),
    [currentCompany, appState, currentYear, activeShift, shiftsList]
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

  const nextShiftId = useMemo(
    () => generateNextShiftId(appState.shifts || [], appState.counters?.shift || 4),
    [appState.shifts, appState.counters?.shift]
  );

  const navigate = (view, empId, reportTab, profileTab) => {
    if (empId) setSelectedEmployeeId(empId);
    if (reportTab) setInitialReportTab(reportTab);
    if (profileTab) setInitialProfileTab(profileTab);
    else if (view === 'profile') setInitialProfileTab('ledger');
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
  const handleSaveEmployee = (rawFormData) => {
    const { previousId, ...formData } = rawFormData;
    const isEdit = employeeModal.mode === 'edit' && Boolean(employeeModal.employee);
    const oldId = isEdit ? previousId || employeeModal.employee.id : null;
    const newId = String(formData.id || '').trim();
    const idChanged = isEdit && oldId !== newId;

    const duplicate = appStateRef.current.employees.some(
      (emp) =>
        emp.id !== oldId &&
        String(emp.id || '').trim().toLowerCase() === newId.toLowerCase()
    );
    if (!newId || duplicate) {
      showToast(`Employee ID "${newId}" is invalid or already in use`, 'warning');
      return;
    }

    commitAppState((prev) => {
      if (isEdit) {
        const nextEmployees = prev.employees.map((emp) => {
          if (emp.id !== oldId) return emp;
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

          const nextShiftHistory = idChanged
            ? (Array.isArray(emp.shiftHistory) ? emp.shiftHistory : []).map((h) => ({
                ...h,
                employeeId: newId,
              }))
            : emp.shiftHistory;

          return {
            ...emp,
            ...formData,
            id: newId,
            employeeId: newId,
            shiftHistory: nextShiftHistory,
            rateHistory: nextHistory,
          };
        });

        const nextAttendance = idChanged
          ? prev.attendanceRecords.map((r) => {
              if (r.employeeId !== oldId) return r;
              const compKey = r.companyId || formData.companyId || 'COMP001';
              const nextKey = `${compKey}_${newId}_${r.date}`;
              return {
                ...r,
                id: nextKey,
                attendanceId: nextKey,
                employeeId: newId,
              };
            })
          : prev.attendanceRecords;

        const nextTransactions = idChanged
          ? prev.transactions.map((t) =>
              t.employeeId === oldId ? { ...t, employeeId: newId } : t
            )
          : prev.transactions;

        return {
          ...prev,
          employees: nextEmployees,
          attendanceRecords: nextAttendance,
          transactions: nextTransactions,
        };
      }

      const newEmp = {
        ...formData,
        id: newId,
        employeeId: newId,
        assignedShift: activeShift
          ? buildEmployeeShiftAssignment(activeShift, {
              effectiveFrom: formData.joiningDate || todayDate,
            })
          : null,
        shiftHistory: [],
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
    setSelectedEmployeeId(newId);
    setEmployeeModal({ isOpen: false, mode: 'add', employee: null });
    showToast(
      isEdit
        ? idChanged
          ? `Updated ${formData.name} (ID: ${oldId} → ${newId})`
          : `Updated ${formData.name}`
        : `Created employee ${formData.name} (${newId})`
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

  // Global / Company Shift Library CRUD
  const handleSaveShift = (shiftData, options = {}) => {
    const isEdit = shiftModal.mode === 'edit';
    commitAppState((prev) => {
      const existingShifts = Array.isArray(prev.shifts) ? prev.shifts : [];
      const exists = existingShifts.some((s) => s.shiftId === shiftData.shiftId);
      const nextShifts = exists
        ? existingShifts.map((s) => (s.shiftId === shiftData.shiftId ? shiftData : s))
        : [...existingShifts, shiftData];

      let nextActiveId = prev.activeShiftId;
      let nextHistory = Array.isArray(prev.shiftHistory) ? [...prev.shiftHistory] : [];

      if (options.setAsActive && shiftData.status === 'Active') {
        const prevShift = existingShifts.find((s) => s.shiftId === prev.activeShiftId);
        nextActiveId = shiftData.shiftId;
        nextHistory = [
          ...nextHistory,
          {
            historyId: `SH_${Date.now()}`,
            companyId: currentCompany?.companyId || '',
            previousShiftId: prevShift?.shiftId || '',
            previousShiftName: prevShift?.name || 'None',
            previousShiftTiming: prevShift ? formatShiftTimingLabel(prevShift) : '',
            newShiftId: shiftData.shiftId,
            newShiftName: shiftData.name,
            newShiftTiming: formatShiftTimingLabel(shiftData),
            changeDate: todayDate,
            effectiveDate: todayDate,
            notes: exists ? 'Updated & set active' : 'Created & set active',
            createdAt: new Date().toISOString(),
          },
        ];
      }

      return {
        ...prev,
        shifts: nextShifts,
        activeShiftId: nextActiveId,
        shiftHistory: nextHistory,
        counters: {
          ...prev.counters,
          shift: exists ? prev.counters?.shift || nextShifts.length + 1 : (prev.counters?.shift || nextShifts.length) + 1,
        },
      };
    });
    setShiftModal({ isOpen: false, mode: 'add', shift: null });
    showToast(isEdit ? `Updated shift "${shiftData.name}"` : `Created shift "${shiftData.name}"`);
  };

  const handleActivateShift = (shiftObj, effectiveDate, notes = '') => {
    if (!shiftObj) return;
    commitAppState((prev) => {
      const prevShift = (prev.shifts || []).find((s) => s.shiftId === prev.activeShiftId);
      const historyEntry = {
        historyId: `SH_${Date.now()}`,
        companyId: currentCompany?.companyId || '',
        previousShiftId: prevShift?.shiftId || '',
        previousShiftName: prevShift?.name || 'None',
        previousShiftTiming: prevShift ? formatShiftTimingLabel(prevShift) : '',
        newShiftId: shiftObj.shiftId,
        newShiftName: shiftObj.name,
        newShiftTiming: formatShiftTimingLabel(shiftObj),
        changeDate: todayDate,
        effectiveDate: effectiveDate || todayDate,
        notes: notes || 'Switched default active shift',
        createdAt: new Date().toISOString(),
      };
      return {
        ...prev,
        activeShiftId: shiftObj.shiftId,
        shiftHistory: [...(prev.shiftHistory || []), historyEntry],
      };
    });
    showToast(`Default active shift set to ${shiftObj.name} (past attendance preserved)`);
  };

  const handleToggleShiftStatus = (shiftId, nextStatus) => {
    commitAppState((prev) => ({
      ...prev,
      shifts: (prev.shifts || []).map((s) =>
        s.shiftId === shiftId ? { ...s, status: nextStatus, updatedAt: new Date().toISOString() } : s
      ),
    }));
    showToast(`Shift marked ${nextStatus}`);
  };

  const handleDeleteShift = (shiftId) => {
    const target = (appState.shifts || []).find((s) => s.shiftId === shiftId);
    commitAppState((prev) => {
      const remaining = (prev.shifts || []).filter((s) => s.shiftId !== shiftId);
      const nextActive =
        prev.activeShiftId === shiftId
          ? remaining.find((s) => s.status === 'Active')?.shiftId || remaining[0]?.shiftId || ''
          : prev.activeShiftId;
      return {
        ...prev,
        shifts: remaining,
        activeShiftId: nextActive,
      };
    });
    showToast(`Deleted shift "${target?.name || shiftId}" (history preserved)`);
  };

  // Individual Employee Shift Settings (independent per employee, never mutates past attendance)
  const handleSaveEmployeeShift = (employeeId, assignment, options = {}) => {
    const targetEmp = appStateRef.current.employees.find((e) => e.id === employeeId);
    if (!targetEmp) return;

    commitAppState((prev) => {
      let nextShifts = Array.isArray(prev.shifts) ? [...prev.shifts] : [];
      let nextShiftCounter = Number(prev.counters?.shift || nextShifts.length + 1);
      let finalShiftId = assignment.shiftId;

      if (options.saveToLibrary) {
        const existingMatch = nextShifts.find(
          (s) =>
            s.name.toLowerCase() === assignment.name.toLowerCase() &&
            s.startTime === assignment.startTime &&
            s.endTime === assignment.endTime
        );
        if (existingMatch) {
          finalShiftId = existingMatch.shiftId;
        } else {
          finalShiftId = generateNextShiftId(nextShifts, nextShiftCounter);
          nextShiftCounter += 1;
          nextShifts.push({
            shiftId: finalShiftId,
            companyId: targetEmp.companyId || prev.currentCompanyId || '',
            name: assignment.name,
            type: assignment.type,
            startTime: assignment.startTime,
            endTime: assignment.endTime,
            breakDuration: assignment.breakDuration,
            gracePeriod: assignment.gracePeriod,
            weeklyOff: assignment.weeklyOff,
            status: 'Active',
            notes: assignment.notes || `Created from ${targetEmp.name}'s profile`,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          });
        }
      }

      const finalAssignment = { ...assignment, shiftId: finalShiftId };
      const nextEmployees = prev.employees.map((emp) => {
        if (emp.id !== employeeId) return emp;
        const prevShift = emp.assignedShift;
        const historyEntry = {
          historyId: `ESH_${emp.id}_${Date.now()}`,
          employeeId: emp.id,
          employeeName: emp.name,
          changeDate: options.changeDate || todayDate,
          effectiveFrom: finalAssignment.effectiveFrom || todayDate,
          effectiveUntil: finalAssignment.effectiveUntil || '',
          previousShiftId: prevShift?.shiftId || '',
          previousShiftName: prevShift?.name || 'Default',
          previousShiftType: prevShift?.type || 'Custom Shift',
          previousShiftStartTime: prevShift?.startTime || '',
          previousShiftEndTime: prevShift?.endTime || '',
          previousBreakDuration: prevShift?.breakDuration ?? 60,
          previousGracePeriod: prevShift?.gracePeriod ?? 15,
          previousWeeklyOff: Array.isArray(prevShift?.weeklyOff) ? prevShift.weeklyOff : ['Sunday'],
          previousEffectiveFrom: prevShift?.effectiveFrom || '',
          previousStatus: prevShift?.status || 'Active',
          previousShiftTiming: prevShift ? formatShiftTimingLabel(prevShift) : '',
          newShiftId: finalAssignment.shiftId,
          newShiftName: finalAssignment.name,
          newShiftType: finalAssignment.type,
          newShiftStartTime: finalAssignment.startTime,
          newShiftEndTime: finalAssignment.endTime,
          newShiftTiming: formatShiftTimingLabel(finalAssignment),
          breakDuration: finalAssignment.breakDuration,
          gracePeriod: finalAssignment.gracePeriod,
          weeklyOff: finalAssignment.weeklyOff,
          status: finalAssignment.status,
          notes: options.notes || finalAssignment.notes || '',
          createdAt: new Date().toISOString(),
        };
        return {
          ...emp,
          assignedShift: finalAssignment,
          weeklyOff: finalAssignment.weeklyOff?.[0] || emp.weeklyOff || 'Sunday',
          shiftHistory: [...(Array.isArray(emp.shiftHistory) ? emp.shiftHistory : []), historyEntry],
        };
      });

      return {
        ...prev,
        employees: nextEmployees,
        shifts: nextShifts,
        counters: { ...prev.counters, shift: nextShiftCounter },
      };
    });

    setEmployeeShiftModal({ isOpen: false, employee: null, mode: 'edit' });
    showToast(
      `Saved "${assignment.name}" for ${targetEmp.name} (effective ${assignment.effectiveFrom}; past attendance preserved)`
    );
  };

  const handleToggleEmployeeShiftStatus = (employeeId, nextStatus) => {
    const targetEmp = appStateRef.current.employees.find((e) => e.id === employeeId);
    if (!targetEmp?.assignedShift) return;
    commitAppState((prev) => ({
      ...prev,
      employees: prev.employees.map((emp) =>
        emp.id === employeeId && emp.assignedShift
          ? {
              ...emp,
              assignedShift: {
                ...emp.assignedShift,
                status: nextStatus,
                updatedAt: new Date().toISOString(),
              },
            }
          : emp
      ),
    }));
    showToast(`${targetEmp.name}'s shift marked ${nextStatus}`);
  };

  const openMonthShiftUpdate = (employeeId = '', monthKey = '') => {
    const resolvedMonth =
      monthKey && /^\d{4}-\d{2}$/.test(monthKey)
        ? monthKey
        : shiftMonth(actualCurrentMonth, -1);
    const resolvedEmpId =
      employeeId ||
      selectedEmployeeId ||
      appStateRef.current.employees.find(
        (e) => e.companyId === currentCompany?.companyId && e.status === 'Active'
      )?.id ||
      '';
    setMonthShiftUpdateModal({
      isOpen: true,
      employeeId: resolvedEmpId,
      monthKey: resolvedMonth,
    });
  };

  // Complete Shift Update: recalculates all attendance records of a selected month for an employee
  // while preserving original punch-in & punch-out times and logging audit history.
  const handleApplyMonthShiftUpdate = ({
    employeeId,
    monthKey,
    newShift,
    recalculateStatus = true,
    applyToCurrentShift = false,
    notes = '',
  }) => {
    const stateSnapshot = appStateRef.current;
    const targetEmp = stateSnapshot.employees.find((e) => e.id === employeeId);
    if (!targetEmp || !monthKey || !newShift) return;

    const nowIso = new Date().toISOString();
    const initialFallbackShift = getEffectiveShiftForEmployee(
      targetEmp,
      `${monthKey}-15`,
      stateSnapshot.shifts || [],
      stateSnapshot.activeShiftId || ''
    );
    const initialCalc = previewOrRecalculateMonthShift({
      employee: targetEmp,
      monthKey,
      newShift,
      attendanceRecords: stateSnapshot.attendanceRecords,
      policy: stateSnapshot.policy,
      recalculateStatus,
      fallbackShift: initialFallbackShift,
      dailyRateFn: (dt) => getEffectiveDailyRate(targetEmp, dt),
      timestampISO: nowIso,
    });
    const resultMeta = {
      affectedCount: initialCalc.affectedCount,
      changedCount: initialCalc.changedCount,
      attendancePctBefore: initialCalc.before.attendancePct,
      attendancePctAfter: initialCalc.after.attendancePct,
      previousTiming: initialCalc.previousShift
        ? formatShiftTimingLabel(initialCalc.previousShift)
        : '—',
      newTiming: formatShiftTimingLabel(initialCalc.newSnapshot),
    };

    commitAppState((prev) => {
      const emp = prev.employees.find((e) => e.id === employeeId);
      if (!emp) return prev;

      const fallbackShift = getEffectiveShiftForEmployee(
        emp,
        `${monthKey}-15`,
        prev.shifts || [],
        prev.activeShiftId || ''
      );

      const calc = previewOrRecalculateMonthShift({
        employee: emp,
        monthKey,
        newShift,
        attendanceRecords: prev.attendanceRecords,
        policy: prev.policy,
        recalculateStatus,
        fallbackShift,
        dailyRateFn: (dt) => getEffectiveDailyRate(emp, dt),
        timestampISO: nowIso,
      });

      const updatedById = new Map(calc.updatedRecords.map((r) => [r.id, r]));
      const nextAttendanceRecords = deduplicateAttendance(
        (prev.attendanceRecords || []).map((r) => updatedById.get(r.id) || r)
      );

      const prevShiftRef = calc.previousShift || emp.assignedShift || null;
      const historyEntry = {
        historyId: `ESH_MONTH_${emp.id}_${monthKey}_${Date.now()}`,
        employeeId: emp.id,
        employeeName: emp.name,
        companyId: emp.companyId,
        scope: 'Month Shift Update',
        targetMonth: monthKey,
        isMonthRecalculation: true,
        affectedRecordsCount: calc.affectedCount,
        changedRecordsCount: calc.changedCount,
        changeDate: todayDate,
        effectiveFrom: calc.monthBounds.startDate,
        effectiveUntil: calc.monthBounds.endDate,
        previousShiftId: prevShiftRef?.shiftId || '',
        previousShiftName: prevShiftRef?.name || 'Default',
        previousShiftType: prevShiftRef?.type || 'Custom Shift',
        previousShiftStartTime: prevShiftRef?.startTime || '',
        previousShiftEndTime: prevShiftRef?.endTime || '',
        previousBreakDuration: prevShiftRef?.breakDuration ?? 60,
        previousGracePeriod: prevShiftRef?.gracePeriod ?? 15,
        previousWeeklyOff: Array.isArray(prevShiftRef?.weeklyOff)
          ? prevShiftRef.weeklyOff
          : ['Sunday'],
        previousEffectiveFrom: prevShiftRef?.effectiveFrom || '',
        previousStatus: prevShiftRef?.status || 'Active',
        previousShiftTiming: prevShiftRef ? formatShiftTimingLabel(prevShiftRef) : '',
        newShiftId: calc.newSnapshot.shiftId,
        newShiftName: calc.newSnapshot.name,
        newShiftType: calc.newSnapshot.type,
        newShiftStartTime: calc.newSnapshot.startTime,
        newShiftEndTime: calc.newSnapshot.endTime,
        newShiftTiming: formatShiftTimingLabel(calc.newSnapshot),
        breakDuration: calc.newSnapshot.breakDuration,
        gracePeriod: calc.newSnapshot.gracePeriod,
        weeklyOff: calc.newSnapshot.weeklyOff,
        status: 'Active',
        recalculatedSummary: {
          before: calc.before,
          after: calc.after,
        },
        notes:
          notes ||
          `Recalculated ${calc.affectedCount} records for ${formatMonthLabel(monthKey)} (${resultMeta.previousTiming} → ${resultMeta.newTiming})`,
        createdAt: nowIso,
      };

      const nextEmployees = prev.employees.map((e) => {
        if (e.id !== employeeId) return e;
        const nextHistory = [
          ...(Array.isArray(e.shiftHistory) ? e.shiftHistory : []),
          historyEntry,
        ];
        const nextAssigned = applyToCurrentShift
          ? buildEmployeeShiftAssignment(calc.newSnapshot, {
              effectiveFrom: todayDate,
              effectiveUntil: '',
              notes: notes || `Updated via Complete Shift Update (${formatMonthLabel(monthKey)})`,
            })
          : e.assignedShift;
        return {
          ...e,
          assignedShift: nextAssigned,
          weeklyOff: applyToCurrentShift
            ? calc.newSnapshot.weeklyOff?.[0] || e.weeklyOff || 'Sunday'
            : e.weeklyOff,
          shiftHistory: nextHistory,
        };
      });

      return {
        ...prev,
        employees: nextEmployees,
        attendanceRecords: nextAttendanceRecords,
      };
    });

    // Keep views focused on the updated month & employee so changes are immediately visible everywhere
    setSelectedEmployeeId(employeeId);
    setAttendanceMonthKey(monthKey);
    setSelectedDashboardMonth(monthKey);
    setDateFilter((prev) => ({
      ...prev,
      mode: 'monthly',
      year: monthKey.slice(0, 4),
      month: monthKey.slice(5, 7),
    }));
    setMonthShiftUpdateModal({ isOpen: false, employeeId: '', monthKey: '' });

    showToast(
      `Updated ${formatMonthLabel(monthKey)} shift for ${targetEmp.name} — recalculated ${resultMeta.affectedCount} records (Attendance: ${resultMeta.attendancePctAfter}%)`
    );
  };

  const handleExportShiftHistoryExcel = () => {
    const companyEmps = appState.employees.filter(
      (e) => e.companyId === currentCompany?.companyId
    );
    const file = exportShiftHistoryExcel({
      shiftHistory: appState.shiftHistory || [],
      employees: companyEmps,
      companyName: currentCompany?.name || 'attendance_pro',
    });
    showToast(`Exported shift change history to ${file}`);
  };

  const handleExportEmployeeShiftExcel = (emp) => {
    if (!emp) return;
    const file = exportEmployeeShiftReportExcel({
      employees: [emp],
      attendanceRecords: appState.attendanceRecords.filter((r) => r.employeeId === emp.id),
      shifts: appState.shifts || [],
      activeShiftId: appState.activeShiftId || '',
      companyName: currentCompany?.name || 'attendance_pro',
      label: `${emp.id}_${emp.name}`,
      todayDate,
    });
    showToast(`Exported ${emp.name}'s shift & attendance report to ${file}`);
  };

  const handleExportAllEmployeeShiftsExcel = () => {
    const companyEmps = appState.employees.filter(
      (e) => e.companyId === currentCompany?.companyId
    );
    const file = exportEmployeeShiftReportExcel({
      employees: companyEmps,
      attendanceRecords: appState.attendanceRecords.filter(
        (r) => r.companyId === currentCompany?.companyId
      ),
      shifts: appState.shifts || [],
      activeShiftId: appState.activeShiftId || '',
      companyName: currentCompany?.name || 'attendance_pro',
      label: 'all_employees',
      todayDate,
    });
    showToast(`Exported employee-wise shift & attendance report to ${file}`);
  };

  // Attendance Actions (Guarded for Active Company & Active Employee, preserves existing shift snapshot)
  const handleSaveAttendance = (payload, options = {}) => {
    const stateNow = appStateRef.current;
    const comp = stateNow.companies.find((c) => c.companyId === payload.companyId);
    const emp = stateNow.employees.find((e) => e.id === payload.employeeId);
    const companyId = emp?.companyId || payload.companyId;
    const key = `${companyId}_${payload.employeeId}_${payload.date}`;
    const existing = stateNow.attendanceRecords.find((r) => r.id === key);
    const existed = Boolean(existing);

    if (comp?.status === 'Inactive') {
      showToast('Cannot mark attendance on an Inactive company', 'warning');
      return;
    }
    if (emp?.status === 'Inactive' && !existed) {
      showToast('Cannot mark new attendance for an Inactive employee', 'warning');
      return;
    }

    const now = new Date();
    const nowIso = now.toISOString();

    // Crucial immutability rule: keep existing shiftSnapshot if already saved; otherwise
    // resolve THAT employee's latest effective shift for payload.date!
    const resolvedEmpShift = emp
      ? getEffectiveShiftForEmployee(emp, payload.date, stateNow.shifts || [], stateNow.activeShiftId || '')
      : activeShift;
    const lockedShiftSnapshot =
      existing?.shiftSnapshot ||
      payload.shiftSnapshot ||
      (resolvedEmpShift ? createShiftSnapshot(resolvedEmpShift) : null);

    const baseMerged = {
      ...(existing || {}),
      ...payload,
      companyId,
      id: key,
      attendanceId: key,
      shiftSnapshot: lockedShiftSnapshot,
      markedTime: payload.markedTime || existing?.markedTime || payload.checkIn || payload.checkOut || formatTime12h(now),
      markedAt: payload.markedAt || existing?.markedAt || nowIso,
      createdAt: existing?.createdAt || nowIso,
      updatedAt: nowIso,
    };

    const shiftEval = evaluateAttendanceAgainstShift(baseMerged, lockedShiftSnapshot);
    const mergedRecord = {
      ...baseMerged,
      punctualityStatus: shiftEval.punctualityStatus,
      earlyByMinutes: shiftEval.earlyByMinutes,
      lateByMinutes: shiftEval.lateByMinutes,
      workingMinutes: shiftEval.workingMinutes,
      workingHours: shiftEval.workingHours,
      overtimeMinutes: shiftEval.overtimeMinutes,
      shortMinutes: shiftEval.shortMinutes,
    };

    const calc = emp
      ? calculateAttendanceRecord(mergedRecord, emp, stateNow.policy, lockedShiftSnapshot)
      : { earnedAmount: 0 };

    commitAppState((prev) => {
      const prevExisting = prev.attendanceRecords.find((r) => r.id === key);
      const nextRec = {
        ...mergedRecord,
        createdAt: prevExisting?.createdAt || mergedRecord.createdAt,
      };
      return {
        ...prev,
        currentCompanyId: companyId,
        attendanceRecords: deduplicateAttendance([
          ...prev.attendanceRecords,
          nextRec,
        ]),
      };
    });

    if (!options.keepModalOpen) {
      setAttendanceModal({ isOpen: false, employeeId: '', date: '' });
    }
    if (!options.silent) {
      showToast(
        options.customToast ||
          (existed
            ? `Updated ${emp?.name || payload.employeeId} (${payload.status})`
            : `Marked ${payload.status} for ${emp?.name || payload.employeeId} • +${formatCurrency(
                calc.earnedAmount
              )}`),
        'success'
      );
    }
  };

  // One-click Mark / Check-In / Check-Out
  const handleQuickMark = (empId, dt, status, action = 'mark') => {
    const stateNow = appStateRef.current;
    const comp = stateNow.companies.find((c) => c.companyId === currentCompany?.companyId);
    const emp = stateNow.employees.find((e) => e.id === empId);
    if (!comp || !emp) return;
    if (comp.status === 'Inactive') {
      showToast('Cannot mark attendance on an Inactive company', 'warning');
      return;
    }
    const key = `${comp.companyId}_${empId}_${dt}`;
    const existing = stateNow.attendanceRecords.find((r) => r.id === key);
    if (emp.status === 'Inactive' && !existing) {
      showToast('Cannot mark new attendance for an Inactive employee', 'warning');
      return;
    }

    const now = new Date();
    const timeNow = formatTime12h(now);
    const nowIso = now.toISOString();

    let nextStatus = status || existing?.status || 'Present';
    let nextCheckIn = existing?.checkIn || '';
    let nextCheckOut = existing?.checkOut || '';
    let toastLabel = '';

    if (action === 'check-in') {
      nextStatus = 'Present';
      nextCheckIn = timeNow;
      toastLabel = `Checked in ${emp.name} at ${timeNow}`;
    } else if (action === 'check-out') {
      nextStatus =
        existing?.status === 'Half Day' || existing?.status === 'Present'
          ? existing.status
          : 'Present';
      nextCheckIn = existing?.checkIn || timeNow;
      nextCheckOut = timeNow;
      toastLabel = `Checked out ${emp.name} at ${timeNow}`;
    } else {
      if (nextStatus === 'Present' || nextStatus === 'Half Day') {
        nextCheckIn = existing?.checkIn || timeNow;
        nextCheckOut = existing?.checkOut || '';
      } else {
        nextCheckIn = '';
        nextCheckOut = '';
      }
      toastLabel = `Marked ${nextStatus} for ${emp.name} at ${timeNow}`;
    }

    handleSaveAttendance(
      {
        companyId: comp.companyId,
        employeeId: empId,
        date: dt,
        status: nextStatus,
        checkIn: nextCheckIn,
        checkOut: nextCheckOut,
        markedTime: timeNow,
        markedAt: nowIso,
        notes: existing?.notes || '',
      },
      { customToast: toastLabel }
    );
  };

  const handleBulkMark = (entries) => {
    if (currentCompany?.status === 'Inactive') {
      showToast('Bulk attendance disabled on Inactive company', 'warning');
      return;
    }
    const now = new Date();
    const nowIso = now.toISOString();
    const timeNow = formatTime12h(now);
    commitAppState((prev) => {
      const existingMap = new Map(prev.attendanceRecords.map((r) => [r.id, r]));
      const empMap = new Map(prev.employees.map((e) => [e.id, e]));
      return {
        ...prev,
        attendanceRecords: deduplicateAttendance([
          ...prev.attendanceRecords,
          ...entries.map((entry) => {
            const key = `${entry.companyId}_${entry.employeeId}_${entry.date}`;
            const existing = existingMap.get(key);
            const emp = empMap.get(entry.employeeId);
            const isWorking = entry.status === 'Present' || entry.status === 'Half Day';
            const resolvedShift = emp
              ? getEffectiveShiftForEmployee(emp, entry.date, prev.shifts || [], prev.activeShiftId || '')
              : null;
            const lockedShiftSnapshot =
              existing?.shiftSnapshot ||
              (resolvedShift ? createShiftSnapshot(resolvedShift) : null);

            const baseMerged = {
              ...(existing || {}),
              ...entry,
              id: key,
              attendanceId: key,
              shiftSnapshot: lockedShiftSnapshot,
              checkIn: isWorking ? existing?.checkIn || timeNow : '',
              checkOut: isWorking ? existing?.checkOut || '' : '',
              markedTime: existing?.markedTime || timeNow,
              markedAt: existing?.markedAt || nowIso,
              createdAt: existing?.createdAt || nowIso,
              updatedAt: nowIso,
            };
            const shiftEval = evaluateAttendanceAgainstShift(baseMerged, lockedShiftSnapshot);
            return {
              ...baseMerged,
              punctualityStatus: shiftEval.punctualityStatus,
              earlyByMinutes: shiftEval.earlyByMinutes,
              lateByMinutes: shiftEval.lateByMinutes,
              workingMinutes: shiftEval.workingMinutes,
              workingHours: shiftEval.workingHours,
              overtimeMinutes: shiftEval.overtimeMinutes,
              shortMinutes: shiftEval.shortMinutes,
            };
          }),
        ]),
      };
    });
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
          <div
            className={`fixed bottom-24 left-4 right-4 lg:bottom-auto lg:top-20 lg:left-auto lg:right-6 lg:max-w-md z-50 flex items-center justify-between gap-3 rounded-2xl px-4 py-3 text-xs sm:text-sm font-semibold text-white shadow-xl ${
              toast.tone === 'warning'
                ? 'bg-amber-700 dark:bg-amber-600'
                : 'bg-slate-900 dark:bg-blue-600'
            }`}
          >
            <span className="flex items-start gap-2">
              {toast.tone === 'warning' ? (
                <AlertCircle size={16} className="mt-0.5 text-amber-200 shrink-0" />
              ) : (
                <CheckCircle2 size={16} className="mt-0.5 text-emerald-400 shrink-0" />
              )}
              <span>{typeof toast === 'string' ? toast : toast.msg}</span>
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
                  shifts={shiftsList}
                  activeShift={activeShift}
                  currentMonthKey={currentMonth}
                  actualCurrentMonthKey={actualCurrentMonth}
                  currentYear={currentYear}
                  todayDate={todayDate}
                  policy={appState.policy}
                  isTransitioning={isTransitioning}
                  onSelectCompany={handleSelectCompany}
                  onChangeDashboardMonth={handleChangeDashboardMonth}
                  onQuickMark={(empId, dt, st) =>
                    handleQuickMark(empId, dt, st, 'mark')
                  }
                  onCheckIn={(empId, dt) =>
                    handleQuickMark(empId, dt, 'Present', 'check-in')
                  }
                  onCheckOut={(empId, dt) =>
                    handleQuickMark(empId, dt, 'Present', 'check-out')
                  }
                  onOpenMarkModal={openMarkModalSafe}
                  onOpenAddEmployee={() =>
                    setEmployeeModal({ isOpen: true, mode: 'add', employee: null })
                  }
                  onOpenAddCompany={() =>
                    setCompanyModal({ isOpen: true, mode: 'add', company: null })
                  }
                  onOpenMonthShiftUpdate={(empId, mk) =>
                    openMonthShiftUpdate(empId, mk || currentMonth)
                  }
                  onNavigate={navigate}
                />
              )}

              {currentView === 'shifts' && (
                <ShiftsView
                  currentCompany={currentCompany}
                  employees={appState.employees}
                  shifts={shiftsList}
                  activeShift={activeShift}
                  shiftHistory={appState.shiftHistory || []}
                  todayDate={todayDate}
                  onOpenAddShift={() =>
                    setShiftModal({ isOpen: true, mode: 'add', shift: null })
                  }
                  onOpenEditShift={(shift) =>
                    setShiftModal({ isOpen: true, mode: 'edit', shift })
                  }
                  onOpenMonthShiftUpdate={(empId, mk) =>
                    openMonthShiftUpdate(empId, mk)
                  }
                  onActivateShift={handleActivateShift}
                  onToggleShiftStatus={handleToggleShiftStatus}
                  onDeleteShift={handleDeleteShift}
                  onExportShiftHistoryExcel={handleExportShiftHistoryExcel}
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
                  shifts={shiftsList}
                  activeShiftId={appState.activeShiftId || ''}
                  todayDate={todayDate}
                  monthKey={`${dateFilter.year}-${dateFilter.month}`}
                  policy={appState.policy}
                  onOpenAdd={() =>
                    setEmployeeModal({ isOpen: true, mode: 'add', employee: null })
                  }
                  onOpenEdit={(emp) =>
                    setEmployeeModal({ isOpen: true, mode: 'edit', employee: emp })
                  }
                  onOpenEmployeeShiftModal={(emp, mode = 'edit') =>
                    setEmployeeShiftModal({ isOpen: true, employee: emp, mode })
                  }
                  onOpenMonthShiftUpdate={(empId, mk) =>
                    openMonthShiftUpdate(empId, mk || `${dateFilter.year}-${dateFilter.month}`)
                  }
                  onExportAllEmployeeShiftsExcel={handleExportAllEmployeeShiftsExcel}
                  onExportEmployeeShiftExcel={handleExportEmployeeShiftExcel}
                  onToggleEmployeeStatus={handleToggleEmployeeStatus}
                  onDeleteEmployee={handleDeleteEmployee}
                  onViewProfile={(empId, tab = 'ledger') => navigate('profile', empId, undefined, tab)}
                />
              )}

              {currentView === 'profile' && (
                <EmployeeSalaryProfileView
                  currentCompany={currentCompany}
                  employees={appState.employees}
                  selectedEmployeeId={selectedEmployeeId}
                  onSelectEmployeeId={setSelectedEmployeeId}
                  initialTab={initialProfileTab}
                  attendanceRecords={appState.attendanceRecords}
                  transactions={appState.transactions}
                  shifts={shiftsList}
                  activeShiftId={appState.activeShiftId || ''}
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
                  onOpenEmployeeShiftModal={(emp, mode = 'edit') =>
                    setEmployeeShiftModal({ isOpen: true, employee: emp, mode })
                  }
                  onOpenMonthShiftUpdate={(empId, mk) =>
                    openMonthShiftUpdate(empId, mk || attendanceMonthKey)
                  }
                  onToggleEmployeeShiftStatus={handleToggleEmployeeShiftStatus}
                  onExportEmployeeShiftExcel={handleExportEmployeeShiftExcel}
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
                  companies={appState.companies}
                  currentCompany={currentCompany}
                  employees={appState.employees}
                  attendanceRecords={appState.attendanceRecords}
                  transactions={appState.transactions}
                  shifts={shiftsList}
                  activeShiftId={appState.activeShiftId || ''}
                  selectedEmployeeId={selectedEmployeeId}
                  onSelectEmployeeId={setSelectedEmployeeId}
                  monthKey={attendanceMonthKey}
                  onChangeMonth={setAttendanceMonthKey}
                  todayDate={todayDate}
                  policy={appState.policy}
                  onQuickMark={(empId, dt, st) =>
                    handleQuickMark(empId, dt, st, 'mark')
                  }
                  onCheckIn={(empId, dt) =>
                    handleQuickMark(empId, dt, 'Present', 'check-in')
                  }
                  onCheckOut={(empId, dt) =>
                    handleQuickMark(empId, dt, 'Present', 'check-out')
                  }
                  onBulkMark={handleBulkMark}
                  onOpenMarkModal={openMarkModalSafe}
                  onOpenMonthShiftUpdate={(empId, mk) =>
                    openMonthShiftUpdate(empId, mk || attendanceMonthKey)
                  }
                  onDeleteAttendance={handleDeleteAttendance}
                  onNotify={showToast}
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
                  shifts={shiftsList}
                  shiftHistory={appState.shiftHistory || []}
                  activeShiftId={appState.activeShiftId || ''}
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
            employees={appState.employees}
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
            shifts={shiftsList}
            activeShiftId={appState.activeShiftId || ''}
            activeShift={(() => {
              const targetEmp = appState.employees.find(
                (e) => e.id === attendanceModal.employeeId
              );
              return targetEmp
                ? getEffectiveShiftForEmployee(
                    targetEmp,
                    attendanceModal.date || todayDate,
                    shiftsList,
                    appState.activeShiftId || ''
                  )
                : activeShift;
            })()}
            initialEmployeeId={attendanceModal.employeeId}
            initialDate={attendanceModal.date}
            onClose={() => setAttendanceModal({ isOpen: false, employeeId: '', date: '' })}
            onSave={handleSaveAttendance}
            onDelete={handleDeleteAttendance}
          />
        )}

        {shiftModal.isOpen && (
          <ShiftFormModal
            isOpen={shiftModal.isOpen}
            mode={shiftModal.mode}
            shift={shiftModal.shift}
            companyId={currentCompany?.companyId || ''}
            generatedShiftId={nextShiftId}
            onClose={() => setShiftModal({ isOpen: false, mode: 'add', shift: null })}
            onSave={handleSaveShift}
          />
        )}

        {employeeShiftModal.isOpen && employeeShiftModal.employee && (
          <EmployeeShiftModal
            isOpen={employeeShiftModal.isOpen}
            employee={employeeShiftModal.employee}
            shifts={shiftsList}
            todayDate={todayDate}
            initialMode={employeeShiftModal.mode}
            onClose={() =>
              setEmployeeShiftModal({ isOpen: false, employee: null, mode: 'edit' })
            }
            onOpenMonthShiftUpdate={(empId) => {
              setEmployeeShiftModal({ isOpen: false, employee: null, mode: 'edit' });
              openMonthShiftUpdate(empId, shiftMonth(actualCurrentMonth, -1));
            }}
            onSaveEmployeeShift={handleSaveEmployeeShift}
          />
        )}

        {monthShiftUpdateModal.isOpen && (
          <CompleteShiftUpdateModal
            isOpen={monthShiftUpdateModal.isOpen}
            employees={appState.employees}
            currentCompany={currentCompany}
            attendanceRecords={appState.attendanceRecords}
            shifts={shiftsList}
            activeShiftId={appState.activeShiftId || ''}
            policy={appState.policy}
            todayDate={todayDate}
            initialEmployeeId={monthShiftUpdateModal.employeeId}
            initialMonthKey={monthShiftUpdateModal.monthKey}
            onClose={() =>
              setMonthShiftUpdateModal({ isOpen: false, employeeId: '', monthKey: '' })
            }
            onApplyMonthShiftUpdate={handleApplyMonthShiftUpdate}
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
