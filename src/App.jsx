import React, { useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2, Fingerprint, Plus, X } from 'lucide-react';
import { AttendanceFormModal } from './components/AttendanceFormModal';
import { BottomNav } from './components/BottomNav';
import { EmployeeFormModal } from './components/EmployeeFormModal';
import { MobileAppBar } from './components/MobileAppBar';
import { PaymentModal } from './components/PaymentModal';
import { PolicyModal } from './components/PolicyModal';
import { Sidebar } from './components/Sidebar';
import { getCurrentMonthKey, getTodayISO } from './utils/dateUtils';
import {
  calculateAttendanceRecord,
  calculateDashboardStats,
  deduplicateAttendance,
  formatCurrency,
  generateNextEmployeeId,
} from './utils/salaryCalculations';
import { clearDatabaseState, loadAppState, saveAppState } from './utils/storage';
import { AttendanceCalendarView } from './views/AttendanceCalendarView';
import { DashboardView } from './views/DashboardView';
import { EmployeeSalaryProfileView } from './views/EmployeeSalaryProfileView';
import { EmployeesView } from './views/EmployeesView';
import { MarkAttendanceView } from './views/MarkAttendanceView';
import { ReportsView } from './views/ReportsView';

export function App() {
  const [appState, setAppState] = useState(() => loadAppState());
  const [currentView, setCurrentView] = useState('dashboard');
  const [initialReportTab, setInitialReportTab] = useState('employee');
  const [monthKey, setMonthKey] = useState(() => getCurrentMonthKey());
  const [selectedEmployeeId, setSelectedEmployeeId] = useState(
    () => loadAppState().employees[0]?.id || ''
  );

  // Modals state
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
  const [paymentModal, setPaymentModal] = useState({
    isOpen: false,
    employee: null,
    remainingPayable: 0,
  });
  const [policyModalOpen, setPolicyModalOpen] = useState(false);

  // Toast
  const [toast, setToast] = useState(null);
  const toastTimer = useRef(null);

  const todayDate = getTodayISO();

  useEffect(() => {
    saveAppState(appState);
  }, [appState]);

  const showToast = (msg) => {
    setToast(msg);
    if (toastTimer.current) {
      window.clearTimeout(toastTimer.current);
    }
    toastTimer.current = window.setTimeout(() => setToast(null), 3200);
  };

  const navigate = (view, empId, reportTab) => {
    if (empId) {
      setSelectedEmployeeId(empId);
    }
    if (reportTab) {
      setInitialReportTab(reportTab);
    }
    setCurrentView(view);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const dashboardStats = useMemo(
    () =>
      calculateDashboardStats({
        employees: appState.employees,
        attendanceRecords: appState.attendanceRecords,
        payments: appState.payments,
        todayDate,
        monthKey,
        policy: appState.policy,
      }),
    [appState, todayDate, monthKey]
  );

  const nextEmployeeId = useMemo(
    () => generateNextEmployeeId(appState.employees, appState.idCounter),
    [appState.employees, appState.idCounter]
  );

  // Employee CRUD
  const handleSaveEmployee = (formData) => {
    setAppState((prev) => {
      if (employeeModal.mode === 'edit' && employeeModal.employee) {
        const updatedEmployees = prev.employees.map((emp) => {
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
            name: formData.name,
            photo: formData.photo,
            mobile: formData.mobile,
            company: formData.company,
            department: formData.department,
            designation: formData.designation,
            joiningDate: formData.joiningDate,
            dailyRate: Number(formData.dailyRate),
            rateHistory: nextHistory,
            monthlyWorkingDays: Number(formData.monthlyWorkingDays),
            weeklyOff: formData.weeklyOff,
            status: formData.status,
            gender: formData.gender,
          };
        });

        return { ...prev, employees: updatedEmployees };
      }

      const newEmployee = {
        id: formData.id,
        name: formData.name,
        photo: formData.photo,
        mobile: formData.mobile,
        company: formData.company,
        department: formData.department,
        designation: formData.designation,
        joiningDate: formData.joiningDate,
        dailyRate: Number(formData.dailyRate),
        rateHistory: [
          {
            effectiveDate: formData.joiningDate || todayDate,
            rate: Number(formData.dailyRate),
          },
        ],
        monthlyWorkingDays: Number(formData.monthlyWorkingDays),
        weeklyOff: formData.weeklyOff,
        status: formData.status,
        avatarBg: '#E6EFFD',
        avatarSkin: '#E8B89A',
        avatarHair: '#1E2430',
        avatarShirt: '#1D4ED8',
        gender: formData.gender,
      };

      setSelectedEmployeeId((cur) => cur || newEmployee.id);
      return {
        ...prev,
        employees: [...prev.employees, newEmployee],
        idCounter: prev.idCounter + 1,
      };
    });

    showToast(
      employeeModal.mode === 'edit'
        ? `Updated ${formData.name} (${formData.id})`
        : `Created ${formData.name} (${formData.id})`
    );
    setEmployeeModal({ isOpen: false, mode: 'add', employee: null });
  };

  const handleDeleteEmployee = (employeeId) => {
    setAppState((prev) => {
      const remaining = prev.employees.filter((e) => e.id !== employeeId);
      if (selectedEmployeeId === employeeId) {
        setSelectedEmployeeId(remaining[0]?.id || '');
      }
      return {
        ...prev,
        employees: remaining,
        attendanceRecords: prev.attendanceRecords.filter(
          (r) => r.employeeId !== employeeId
        ),
        payments: prev.payments.filter((p) => p.employeeId !== employeeId),
      };
    });
    showToast(`Deleted employee ${employeeId} and recalculated payroll`);
  };

  // Attendance Upsert (duplicate-safe) & Delete
  const handleSaveAttendance = (payload) => {
    const key = `${payload.employeeId}_${payload.date}`;
    const existed = appState.attendanceRecords.some((r) => r.id === key);
    const emp = appState.employees.find((e) => e.id === payload.employeeId);
    const calc = emp
      ? calculateAttendanceRecord(payload, emp, appState.policy)
      : { earnedAmount: 0 };

    setAppState((prev) => ({
      ...prev,
      attendanceRecords: deduplicateAttendance([
        ...prev.attendanceRecords,
        { ...payload, id: key },
      ]),
    }));

    setAttendanceModal({ isOpen: false, employeeId: '', date: '' });
    const empName = emp?.name || payload.employeeId;
    showToast(
      existed
        ? `Updated ${empName} (${payload.date}): ${payload.status} • +${formatCurrency(
            calc.earnedAmount
          )} added`
        : `Marked ${payload.status} for ${empName} • +${formatCurrency(
            calc.earnedAmount
          )} added to salary`
    );
  };

  const handleDeleteAttendance = (recordId) => {
    setAppState((prev) => ({
      ...prev,
      attendanceRecords: prev.attendanceRecords.filter((r) => r.id !== recordId),
    }));
    setAttendanceModal({ isOpen: false, employeeId: '', date: '' });
    showToast('Deleted attendance entry & recalculated salary');
  };

  // Payments / Advances / Adjustments
  const handleSavePayment = (paymentPayload) => {
    const newTx = {
      ...paymentPayload,
      id: `PAY_${Date.now()}`,
    };
    setAppState((prev) => ({
      ...prev,
      payments: [...prev.payments, newTx],
    }));
    setPaymentModal({ isOpen: false, employee: null, remainingPayable: 0 });
    showToast(
      `Recorded ${paymentPayload.type} of ${formatCurrency(paymentPayload.amount)}`
    );
  };

  const handleDeletePayment = (paymentId) => {
    setAppState((prev) => ({
      ...prev,
      payments: prev.payments.filter((p) => p.id !== paymentId),
    }));
    showToast('Removed payment transaction');
  };

  // Company Policy
  const handleTogglePolicy = (key, value) => {
    setAppState((prev) => ({
      ...prev,
      policy: {
        ...prev.policy,
        [key]: value,
      },
    }));
    showToast('Updated company salary policy & recalculated totals');
  };

  const handleResetDemo = () => {
    const empty = clearDatabaseState();
    setAppState(empty);
    setSelectedEmployeeId('');
    setMonthKey(getCurrentMonthKey());
    setPolicyModalOpen(false);
    showToast('Database cleared — fresh empty workspace ready');
  };

  const openMarkModalSafe = (empId, dt) => {
    if (appState.employees.length === 0) {
      setEmployeeModal({ isOpen: true, mode: 'add', employee: null });
      showToast('Create your first employee profile to mark attendance');
      return;
    }
    setAttendanceModal({
      isOpen: true,
      employeeId: empId || selectedEmployeeId || appState.employees[0].id,
      date: dt || todayDate,
    });
  };

  const handleQuickMark = (employeeId, date, status) => {
    handleSaveAttendance({
      employeeId,
      date,
      status,
      checkIn: status === 'Present' || status === 'Half Day' ? '09:15 AM' : '',
      checkOut: status === 'Present' ? '06:00 PM' : status === 'Half Day' ? '01:30 PM' : '',
      notes: '',
    });
  };

  return (
    <div className="min-h-[100dvh] bg-[#F4F7FC] flex overflow-x-clip">
      <Sidebar
        currentView={currentView}
        onNavigate={(view) => navigate(view)}
        onOpenPolicy={() => setPolicyModalOpen(true)}
        activeEmployeesCount={dashboardStats.activeEmployees}
        todayEarnedLabel={formatCurrency(dashboardStats.todayTotalSalaryEarning)}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        <MobileAppBar
          currentView={currentView}
          todayEarnedLabel={formatCurrency(dashboardStats.todayTotalSalaryEarning)}
          onBack={() => navigate('employees')}
          onOpenDailyReport={() => navigate('reports', undefined, 'daily')}
          onOpenPolicy={() => setPolicyModalOpen(true)}
          onOpenAddEmployee={() =>
            setEmployeeModal({ isOpen: true, mode: 'add', employee: null })
          }
        />

        {toast && (
          <div className="fixed bottom-24 left-4 right-4 lg:bottom-auto lg:top-4 lg:left-auto lg:right-6 lg:max-w-md z-50 flex items-center justify-between gap-3 rounded-2xl bg-slate-900 px-4 py-3 text-xs sm:text-sm font-semibold text-white shadow-xl">
            <span className="flex items-center gap-2">
              <CheckCircle2 size={16} className="text-emerald-400 shrink-0" />
              <span>{toast}</span>
            </span>
            <button type="button" onClick={() => setToast(null)} aria-label="Dismiss">
              <X size={15} className="text-slate-400 hover:text-white" />
            </button>
          </div>
        )}

        <main className="mx-auto w-full max-w-7xl flex-1 px-3.5 pt-4 pb-32 sm:px-6 sm:pt-6 lg:px-8 lg:pb-10">
          {currentView === 'dashboard' && (
            <DashboardView
              stats={dashboardStats}
              employees={appState.employees}
              attendanceRecords={appState.attendanceRecords}
              todayDate={todayDate}
              monthKey={monthKey}
              policy={appState.policy}
              onNavigate={navigate}
              onQuickMark={handleQuickMark}
              onOpenMarkModal={(empId, dt) => openMarkModalSafe(empId, dt)}
              onOpenAddEmployee={() =>
                setEmployeeModal({ isOpen: true, mode: 'add', employee: null })
              }
              onOpenPolicy={() => setPolicyModalOpen(true)}
            />
          )}

          {currentView === 'attendance' && (
            <AttendanceCalendarView
              employees={appState.employees}
              attendanceRecords={appState.attendanceRecords}
              payments={appState.payments}
              selectedEmployeeId={selectedEmployeeId}
              onSelectEmployeeId={setSelectedEmployeeId}
              monthKey={monthKey}
              onChangeMonth={setMonthKey}
              todayDate={todayDate}
              policy={appState.policy}
              onNavigate={navigate}
              onQuickMark={handleQuickMark}
              onOpenMarkModal={(empId, dt) => openMarkModalSafe(empId, dt)}
              onOpenAddEmployee={() =>
                setEmployeeModal({ isOpen: true, mode: 'add', employee: null })
              }
              onDeleteAttendance={handleDeleteAttendance}
            />
          )}

          {currentView === 'mark' && (
            <MarkAttendanceView
              employees={appState.employees}
              attendanceRecords={appState.attendanceRecords}
              policy={appState.policy}
              onSaveAttendance={handleSaveAttendance}
              onDeleteAttendance={handleDeleteAttendance}
              onOpenAddEmployee={() =>
                setEmployeeModal({ isOpen: true, mode: 'add', employee: null })
              }
            />
          )}

          {currentView === 'employees' && (
            <EmployeesView
              employees={appState.employees}
              attendanceRecords={appState.attendanceRecords}
              payments={appState.payments}
              monthKey={monthKey}
              policy={appState.policy}
              onOpenAdd={() =>
                setEmployeeModal({ isOpen: true, mode: 'add', employee: null })
              }
              onOpenEdit={(emp) =>
                setEmployeeModal({ isOpen: true, mode: 'edit', employee: emp })
              }
              onDeleteEmployee={handleDeleteEmployee}
              onViewProfile={(empId) => navigate('profile', empId)}
            />
          )}

          {(currentView === 'profile' || currentView === 'salary') && (
            <EmployeeSalaryProfileView
              employees={appState.employees}
              selectedEmployeeId={selectedEmployeeId}
              onSelectEmployeeId={setSelectedEmployeeId}
              attendanceRecords={appState.attendanceRecords}
              payments={appState.payments}
              monthKey={monthKey}
              onChangeMonth={setMonthKey}
              todayDate={todayDate}
              policy={appState.policy}
              onBack={() => navigate('employees')}
              onOpenAddEmployee={() =>
                setEmployeeModal({ isOpen: true, mode: 'add', employee: null })
              }
              onEditEmployee={(emp) =>
                setEmployeeModal({ isOpen: true, mode: 'edit', employee: emp })
              }
              onOpenMarkModal={(empId, dt) => openMarkModalSafe(empId, dt)}
              onDeleteAttendance={handleDeleteAttendance}
              onOpenPaymentModal={(emp, remaining) =>
                setPaymentModal({
                  isOpen: true,
                  employee: emp,
                  remainingPayable: remaining,
                })
              }
              onDeletePayment={handleDeletePayment}
            />
          )}

          {currentView === 'reports' && (
            <ReportsView
              employees={appState.employees}
              attendanceRecords={appState.attendanceRecords}
              payments={appState.payments}
              monthKey={monthKey}
              onChangeMonth={setMonthKey}
              todayDate={todayDate}
              policy={appState.policy}
              initialReportType={initialReportTab}
              onOpenProfile={(empId) => navigate('profile', empId)}
              onOpenMarkModal={(empId, dt) => openMarkModalSafe(empId, dt)}
              onNotify={showToast}
            />
          )}
        </main>

        <BottomNav currentView={currentView} onNavigate={(view) => navigate(view)} />

        {/* Android Floating Action Button (FAB) */}
        {currentView !== 'mark' && currentView !== 'reports' && (
          <button
            type="button"
            onClick={() => {
              if (currentView === 'employees' || appState.employees.length === 0) {
                setEmployeeModal({ isOpen: true, mode: 'add', employee: null });
              } else {
                openMarkModalSafe(selectedEmployeeId, todayDate);
              }
            }}
            className="fixed bottom-[94px] right-4 z-30 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-500 via-blue-600 to-indigo-600 text-white shadow-xl shadow-blue-600/35 ring-4 ring-white/80 active:scale-90 transition-transform lg:hidden"
            aria-label={
              currentView === 'employees' || appState.employees.length === 0
                ? 'Add Employee'
                : 'Quick Mark Today'
            }
          >
            {currentView === 'employees' || appState.employees.length === 0 ? (
              <Plus size={24} />
            ) : (
              <Fingerprint size={24} />
            )}
          </button>
        )}
      </div>

      {/* Modals */}
      <EmployeeFormModal
        isOpen={employeeModal.isOpen}
        mode={employeeModal.mode}
        employee={employeeModal.employee}
        generatedId={nextEmployeeId}
        onClose={() =>
          setEmployeeModal({ isOpen: false, mode: 'add', employee: null })
        }
        onSave={handleSaveEmployee}
      />

      <AttendanceFormModal
        isOpen={attendanceModal.isOpen}
        employees={appState.employees}
        existingRecords={appState.attendanceRecords}
        initialEmployeeId={attendanceModal.employeeId}
        initialDate={attendanceModal.date}
        policy={appState.policy}
        onClose={() =>
          setAttendanceModal({ isOpen: false, employeeId: '', date: '' })
        }
        onSave={handleSaveAttendance}
        onDelete={handleDeleteAttendance}
      />

      <PaymentModal
        isOpen={paymentModal.isOpen}
        employee={paymentModal.employee}
        monthKey={monthKey}
        remainingPayable={paymentModal.remainingPayable}
        onClose={() =>
          setPaymentModal({ isOpen: false, employee: null, remainingPayable: 0 })
        }
        onSave={handleSavePayment}
      />

      <PolicyModal
        isOpen={policyModalOpen}
        policy={appState.policy}
        onTogglePolicy={handleTogglePolicy}
        onResetDemo={handleResetDemo}
        onClose={() => setPolicyModalOpen(false)}
      />
    </div>
  );
}

export default App;
