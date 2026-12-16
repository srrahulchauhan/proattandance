import React, { useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2, X } from 'lucide-react';
import { AttendanceFormModal } from './components/AttendanceFormModal';
import { BottomNav } from './components/BottomNav';
import { EmployeeFormModal } from './components/EmployeeFormModal';
import { PaymentModal } from './components/PaymentModal';
import { PolicyModal } from './components/PolicyModal';
import { Sidebar } from './components/Sidebar';
import { getCurrentMonthKey, getTodayISO } from './utils/dateUtils';
import {
  calculateDashboardStats,
  deduplicateAttendance,
  formatCurrency,
  generateNextEmployeeId,
} from './utils/salaryCalculations';
import { loadAppState, resetDemoState, saveAppState } from './utils/storage';
import { AttendanceCalendarView } from './views/AttendanceCalendarView';
import { DashboardView } from './views/DashboardView';
import { EmployeeSalaryProfileView } from './views/EmployeeSalaryProfileView';
import { EmployeesView } from './views/EmployeesView';
import { MarkAttendanceView } from './views/MarkAttendanceView';
import { ReportsView } from './views/ReportsView';

export function App() {
  const [appState, setAppState] = useState(() => loadAppState());
  const [currentView, setCurrentView] = useState('dashboard');
  const [monthKey, setMonthKey] = useState(() => getCurrentMonthKey());
  const [selectedEmployeeId, setSelectedEmployeeId] = useState(
    () => loadAppState().employees[0]?.id || 'EMP001'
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

  const navigate = (view, empId) => {
    if (empId) {
      setSelectedEmployeeId(empId);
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
            const effDate = formData.rateEffectiveDate || todayDate;
            nextHistory = [
              ...baseHistory.filter((h) => h.effectiveDate !== effDate),
              { effectiveDate: effDate, rate: Number(formData.dailyRate) },
            ].sort((a, b) => a.effectiveDate.localeCompare(b.effectiveDate));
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

    setAppState((prev) => ({
      ...prev,
      attendanceRecords: deduplicateAttendance([
        ...prev.attendanceRecords,
        { ...payload, id: key },
      ]),
    }));

    setAttendanceModal({ isOpen: false, employeeId: '', date: '' });
    showToast(
      existed
        ? `Updated attendance for ${payload.date} (${payload.status})`
        : `Marked ${payload.status} for ${payload.date}`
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
    const fresh = resetDemoState();
    setAppState(fresh);
    setSelectedEmployeeId(fresh.employees[0]?.id || '');
    setMonthKey(getCurrentMonthKey());
    setPolicyModalOpen(false);
    showToast('Sample data reset to fresh state');
  };

  return (
    <div className="min-h-screen bg-[#F4F7FC] flex">
      <Sidebar
        currentView={currentView}
        onNavigate={(view) => navigate(view)}
        onOpenPolicy={() => setPolicyModalOpen(true)}
        activeEmployeesCount={dashboardStats.activeEmployees}
        todayEarnedLabel={formatCurrency(dashboardStats.todayTotalSalaryEarning)}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        {toast && (
          <div className="fixed top-4 right-4 left-4 sm:left-auto sm:max-w-md z-50 flex items-center justify-between gap-3 rounded-2xl bg-slate-900 px-4 py-3 text-xs sm:text-sm font-semibold text-white shadow-xl">
            <span className="flex items-center gap-2">
              <CheckCircle2 size={16} className="text-emerald-400 shrink-0" />
              <span>{toast}</span>
            </span>
            <button type="button" onClick={() => setToast(null)} aria-label="Dismiss">
              <X size={15} className="text-slate-400 hover:text-white" />
            </button>
          </div>
        )}

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 pt-4 pb-24 sm:px-6 sm:pt-6 lg:px-8 lg:pb-10">
          {currentView === 'dashboard' && (
            <DashboardView
              stats={dashboardStats}
              employees={appState.employees}
              attendanceRecords={appState.attendanceRecords}
              todayDate={todayDate}
              monthKey={monthKey}
              policy={appState.policy}
              onNavigate={navigate}
              onOpenMarkModal={(empId, dt) =>
                setAttendanceModal({
                  isOpen: true,
                  employeeId: empId || appState.employees[0]?.id || '',
                  date: dt || todayDate,
                })
              }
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
              onOpenMarkModal={(empId, dt) =>
                setAttendanceModal({
                  isOpen: true,
                  employeeId: empId || selectedEmployeeId,
                  date: dt || todayDate,
                })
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
              onEditEmployee={(emp) =>
                setEmployeeModal({ isOpen: true, mode: 'edit', employee: emp })
              }
              onOpenMarkModal={(empId, dt) =>
                setAttendanceModal({
                  isOpen: true,
                  employeeId: empId,
                  date: dt || todayDate,
                })
              }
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
              onNotify={showToast}
            />
          )}
        </main>

        <BottomNav currentView={currentView} onNavigate={(view) => navigate(view)} />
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
