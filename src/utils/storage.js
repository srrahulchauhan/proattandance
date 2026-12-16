import { getCurrentMonthKey, getTodayISO, getWeekdayName } from './dateUtils';

const STORAGE_KEY = 'attendance_pro_salary_system_v2';

export const DEFAULT_POLICY = {
  weeklyOffPaid: true,
  holidayPaid: true,
};

function buildInitialSeed() {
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
    {
      id: 'EMP003',
      name: 'Amit Kumar',
      photo: '',
      mobile: '+91 9811234567',
      company: 'Apex Logistics',
      department: 'Sales & Growth',
      designation: 'Sales Executive',
      joiningDate: '2024-07-19',
      dailyRate: 750,
      rateHistory: [{ effectiveDate: '2024-07-19', rate: 750 }],
      monthlyWorkingDays: 26,
      weeklyOff: 'Sunday',
      status: 'Active',
      avatarBg: '#E0F2FE',
      avatarSkin: '#D9A382',
      avatarHair: '#1C1F26',
      avatarShirt: '#1E3A5F',
      gender: 'male',
    },
    {
      id: 'EMP004',
      name: 'Neha Singh',
      photo: '',
      mobile: '+91 9765432109',
      company: 'ABC Tech Pvt Ltd',
      department: 'Finance',
      designation: 'Accountant',
      joiningDate: '2023-11-11',
      dailyRate: 950,
      rateHistory: [{ effectiveDate: '2023-11-11', rate: 950 }],
      monthlyWorkingDays: 26,
      weeklyOff: 'Saturday',
      status: 'Active',
      avatarBg: '#EDE9FE',
      avatarSkin: '#EFC6AA',
      avatarHair: '#261C1B',
      avatarShirt: '#2563EB',
      gender: 'female',
    },
    {
      id: 'EMP005',
      name: 'Rohit Verma',
      photo: '',
      mobile: '+91 9910223344',
      company: 'Apex Logistics',
      department: 'Operations',
      designation: 'Support Staff',
      joiningDate: '2025-02-02',
      dailyRate: 650,
      rateHistory: [{ effectiveDate: '2025-02-02', rate: 650 }],
      monthlyWorkingDays: 26,
      weeklyOff: 'Sunday',
      status: 'Active',
      avatarBg: '#DCFCE7',
      avatarSkin: '#DFAB8B',
      avatarHair: '#1E2229',
      avatarShirt: '#334155',
      gender: 'male',
    },
    {
      id: 'EMP006',
      name: 'Sneha Gupta',
      photo: '',
      mobile: '+91 9898112233',
      company: 'ABC Tech Pvt Ltd',
      department: 'Product Design',
      designation: 'UI/UX Designer',
      joiningDate: '2024-08-22',
      dailyRate: 900,
      rateHistory: [{ effectiveDate: '2024-08-22', rate: 900 }],
      monthlyWorkingDays: 24,
      weeklyOff: 'Sunday',
      status: 'Active',
      avatarBg: '#FEF3C7',
      avatarSkin: '#F0C7AD',
      avatarHair: '#31211E',
      avatarShirt: '#1D4ED8',
      gender: 'female',
    },
  ];

  const attendanceRecords = [];
  const maxSeedDay = Math.min(todayDay, new Date(year, month, 0).getDate());

  employees.forEach((emp, empIdx) => {
    for (let d = 1; d <= maxSeedDay; d += 1) {
      const dateStr = `${monthKey}-${String(d).padStart(2, '0')}`;
      const weekday = getWeekdayName(dateStr);

      let status = 'Present';
      let checkIn = '09:15 AM';
      let checkOut = '06:00 PM';

      if (weekday === emp.weeklyOff) {
        status = 'Weekly Off';
        checkIn = '';
        checkOut = '';
      } else if (d === maxSeedDay) {
        // Make today's breakdown varied and clear
        if (empIdx === 2) {
          status = 'Half Day';
          checkIn = '09:30 AM';
          checkOut = '01:45 PM';
        } else if (empIdx === 4) {
          status = 'Absent';
          checkIn = '';
          checkOut = '';
        }
      } else if ((d + empIdx) % 11 === 0) {
        status = 'Half Day';
        checkOut = '01:30 PM';
      } else if ((d + empIdx) % 13 === 0) {
        status = 'Absent';
        checkIn = '';
        checkOut = '';
      } else if (d === 5 && empIdx === 1) {
        status = 'Paid Leave';
        checkIn = '';
        checkOut = '';
      }

      attendanceRecords.push({
        id: `${emp.id}_${dateStr}`,
        employeeId: emp.id,
        date: dateStr,
        status,
        checkIn,
        checkOut,
        notes: '',
      });
    }
  });

  const payments = [
    {
      id: 'PAY_SEED_1',
      employeeId: 'EMP001',
      month: monthKey,
      date: `${monthKey}-05`,
      type: 'Advance',
      amount: 2000,
      note: 'Mid-month advance',
    },
    {
      id: 'PAY_SEED_2',
      employeeId: 'EMP001',
      month: monthKey,
      date: `${monthKey}-10`,
      type: 'Salary Payment',
      amount: 4000,
      note: 'Partial salary payout',
    },
    {
      id: 'PAY_SEED_3',
      employeeId: 'EMP002',
      month: monthKey,
      date: `${monthKey}-10`,
      type: 'Salary Payment',
      amount: 7000,
      note: 'Partial salary payout',
    },
    {
      id: 'PAY_SEED_4',
      employeeId: 'EMP004',
      month: monthKey,
      date: `${monthKey}-08`,
      type: 'Advance',
      amount: 1500,
      note: 'Medical advance',
    },
  ];

  return {
    employees,
    attendanceRecords,
    payments,
    policy: DEFAULT_POLICY,
    idCounter: 7,
  };
}

export function loadAppState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const seed = buildInitialSeed();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
      return seed;
    }
    const parsed = JSON.parse(raw);
    return {
      employees: Array.isArray(parsed.employees) ? parsed.employees : [],
      attendanceRecords: Array.isArray(parsed.attendanceRecords)
        ? parsed.attendanceRecords
        : [],
      payments: Array.isArray(parsed.payments) ? parsed.payments : [],
      policy: parsed.policy ? { ...DEFAULT_POLICY, ...parsed.policy } : DEFAULT_POLICY,
      idCounter: Number(parsed.idCounter || 1),
    };
  } catch {
    return buildInitialSeed();
  }
}

export function saveAppState(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota errors cleanly
  }
}

export function resetDemoState() {
  const seed = buildInitialSeed();
  saveAppState(seed);
  return seed;
}
