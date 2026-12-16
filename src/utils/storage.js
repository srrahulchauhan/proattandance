import { getCurrentMonthKey, getTodayISO, getWeekdayName } from './dateUtils';

const STORAGE_KEY = 'attendance_pro_salary_system_v3';
const LEGACY_KEYS = ['attendance_pro_salary_system_v2', 'attendance_pro_data'];

export const DEFAULT_POLICY = {
  weeklyOffPaid: true,
  holidayPaid: true,
};

export function buildEmptyState() {
  return {
    employees: [],
    attendanceRecords: [],
    payments: [],
    policy: { ...DEFAULT_POLICY },
    idCounter: 1,
  };
}

export function buildSampleSeed() {
  const today = getTodayISO();
  const monthKey = getCurrentMonthKey();
  const [year, month, todayDay] = today.split('-').map(Number);

  const employees = [
    {
      id: 'EMP001',
      name: 'Rahul Chauhan',
      photo: '',
      mobile: '+91 9876543210',
      company: 'ABC Tech Pvt Ltd',
      department: 'Development',
      designation: 'Software Developer',
      joiningDate: '2025-01-15',
      dailyRate: 800,
      rateHistory: [{ effectiveDate: '2025-01-15', rate: 800 }],
      monthlyWorkingDays: 26,
      weeklyOff: 'Sunday',
      status: 'Active',
      avatarBg: '#E6EFFD',
      avatarSkin: '#E8B89A',
      avatarHair: '#1E2430',
      avatarShirt: '#2C3E50',
      gender: 'male',
    },
    {
      id: 'EMP002',
      name: 'Priya Sharma',
      photo: '',
      mobile: '+91 9823411220',
      company: 'ABC Tech Pvt Ltd',
      department: 'Human Resources',
      designation: 'HR Manager',
      joiningDate: '2024-03-04',
      dailyRate: 1100,
      rateHistory: [{ effectiveDate: '2024-03-04', rate: 1100 }],
      monthlyWorkingDays: 26,
      weeklyOff: 'Sunday',
      status: 'Active',
      avatarBg: '#FCE7F3',
      avatarSkin: '#ECC3A6',
      avatarHair: '#2A1E1C',
      avatarShirt: '#3B5998',
      gender: 'female',
    },
  ];

  const attendanceRecords = [];
  const maxSeedDay = Math.min(todayDay, new Date(year, month, 0).getDate());

  employees.forEach((emp) => {
    for (let d = 1; d <= maxSeedDay; d += 1) {
      const dateStr = `${monthKey}-${String(d).padStart(2, '0')}`;
      const weekday = getWeekdayName(dateStr);
      const isOff = weekday === emp.weeklyOff;
      attendanceRecords.push({
        id: `${emp.id}_${dateStr}`,
        employeeId: emp.id,
        date: dateStr,
        status: isOff ? 'Weekly Off' : 'Present',
        checkIn: isOff ? '' : '09:15 AM',
        checkOut: isOff ? '' : '06:00 PM',
        notes: '',
      });
    }
  });

  return {
    employees,
    attendanceRecords,
    payments: [],
    policy: { ...DEFAULT_POLICY },
    idCounter: 3,
  };
}

export function loadAppState() {
  try {
    for (const oldKey of LEGACY_KEYS) {
      localStorage.removeItem(oldKey);
    }
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const empty = buildEmptyState();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(empty));
      return empty;
    }
    const parsed = JSON.parse(raw);
    return {
      employees: Array.isArray(parsed.employees) ? parsed.employees : [],
      attendanceRecords: Array.isArray(parsed.attendanceRecords)
        ? parsed.attendanceRecords
        : [],
      payments: Array.isArray(parsed.payments) ? parsed.payments : [],
      policy: parsed.policy ? { ...DEFAULT_POLICY, ...parsed.policy } : { ...DEFAULT_POLICY },
      idCounter: Number(parsed.idCounter || 1),
    };
  } catch {
    return buildEmptyState();
  }
}

export function saveAppState(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export function clearDatabaseState() {
  const empty = buildEmptyState();
  saveAppState(empty);
  return empty;
}
