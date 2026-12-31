import { getCurrentMonthKey, getTodayISO, getWeekdayName, shiftMonth } from './dateUtils';
import {
  buildDefaultShiftsForCompany,
  buildEmployeeShiftAssignment,
  createShiftSnapshot,
  evaluateAttendanceAgainstShift,
} from './shiftUtils';

export const STORAGE_KEY = 'attendance_pro_saas_v4';
export const UI_STATE_KEY = 'attendance_pro_ui_state_v1';
const PREV_STORAGE_KEY = 'attendance_pro_salary_system_v3';

export const DEFAULT_POLICY = {
  weeklyOffPaid: true,
  holidayPaid: true,
  leavePaid: true,
};

export const DEFAULT_SETTINGS = {
  theme: 'light',
  googleClientId: '',
  googleAccessToken: '',
  notificationsEnabled: true,
};

export function buildEmptySaaSState() {
  return {
    companies: [],
    currentCompanyId: '',
    employees: [],
    attendanceRecords: [],
    transactions: [],
    shifts: buildDefaultShiftsForCompany(''),
    activeShiftId: 'SHIFT001',
    shiftHistory: [],
    policy: { ...DEFAULT_POLICY },
    settings: { ...DEFAULT_SETTINGS },
    counters: {
      company: 1,
      employee: 1,
      transaction: 1,
      shift: 4,
    },
  };
}

export function buildInitialSaaSPreview() {
  const today = getTodayISO();
  const currentMonth = getCurrentMonthKey();
  const prevMonth = shiftMonth(currentMonth, -1);
  const [curY, curM, curDay] = today.split('-').map(Number);
  const [prevY, prevM] = prevMonth.split('-').map(Number);

  const companies = [
    {
      companyId: 'COMP001',
      name: 'Aptara',
      logo: '',
      brandColor: '#1668E3',
      location: 'Noida, India',
      address: 'Sector 63, Noida, Uttar Pradesh 201301',
      department: 'Engineering & Operations',
      designation: 'Payroll & Operations Lead',
      employmentType: 'Full-Time',
      joiningDate: `${prevY}-01-15`,
      leavingDate: '',
      status: 'Active',
      monthlySalary: 32000,
      dailySalary: 1231,
      salaryType: 'Monthly',
      salaryPaymentDate: '5',
      workingDaysPerMonth: 26,
      salaryNotes: 'Monthly payroll cycle on 5th of every month',
      offerLetterReceived: 'Yes',
      offerLetterFile: null,
      offerLetterDate: `${prevY}-01-05`,
      offerLetterNotes: 'Signed digital offer letter',
      documents: {
        appointmentLetter: null,
        relievingLetter: null,
        experienceLetter: null,
        otherDocuments: null,
      },
    },
    {
      companyId: 'COMP002',
      name: 'ABC Technologies',
      logo: '',
      brandColor: '#7C3AED',
      location: 'Gurugram, India',
      address: 'Cyber City, Phase II, Gurugram',
      department: 'Software Development',
      designation: 'Frontend Developer',
      employmentType: 'Full-Time',
      joiningDate: '2023-04-01',
      leavingDate: `${prevY - 1}-12-20`,
      status: 'Inactive',
      monthlySalary: 24000,
      dailySalary: 923,
      salaryType: 'Monthly',
      salaryPaymentDate: '1',
      workingDaysPerMonth: 26,
      salaryNotes: 'Full and final settlement completed',
      offerLetterReceived: 'Yes',
      offerLetterFile: null,
      offerLetterDate: '2023-03-20',
      offerLetterNotes: 'Hard copy & PDF archived',
      documents: {
        appointmentLetter: null,
        relievingLetter: null,
        experienceLetter: null,
        otherDocuments: null,
      },
    },
    {
      companyId: 'COMP003',
      name: 'XYZ Solutions',
      logo: '',
      brandColor: '#059669',
      location: 'Bengaluru, India',
      address: 'Indiranagar, 100 Feet Road, Bengaluru',
      department: 'Product & UI',
      designation: 'Junior UI Developer',
      employmentType: 'Contract',
      joiningDate: '2022-02-10',
      leavingDate: '2023-03-15',
      status: 'Inactive',
      monthlySalary: 18000,
      dailySalary: 692,
      salaryType: 'Daily',
      salaryPaymentDate: '7',
      workingDaysPerMonth: 26,
      salaryNotes: 'Completed 13-month contract',
      offerLetterReceived: 'Yes',
      offerLetterFile: null,
      offerLetterDate: '2022-02-01',
      offerLetterNotes: 'Contract engagement letter',
      documents: {
        appointmentLetter: null,
        relievingLetter: null,
        experienceLetter: null,
        otherDocuments: null,
      },
    },
  ];

  const employees = [
    {
      id: 'EMP001',
      employeeId: 'EMP001',
      companyId: 'COMP001',
      name: 'Rahul Chauhan',
      photo: '',
      mobile: '+91 9876543210',
      email: 'rahul.chauhan@aptara.com',
      company: 'Aptara',
      department: 'Development',
      designation: 'Software Developer',
      joiningDate: `${prevY}-02-01`,
      monthlySalary: 20800,
      dailyRate: 800,
      monthlyWorkingDays: 26,
      rateHistory: [{ effectiveDate: `${prevY}-02-01`, rate: 800 }],
      weeklyOff: 'Sunday',
      status: 'Active',
      gender: 'male',
      avatarBg: '#E6EFFD',
      avatarSkin: '#E8B89A',
      avatarHair: '#1E2430',
      avatarShirt: '#2C3E50',
    },
    {
      id: 'EMP002',
      employeeId: 'EMP002',
      companyId: 'COMP001',
      name: 'Priya Sharma',
      photo: '',
      mobile: '+91 9823411220',
      email: 'priya.sharma@aptara.com',
      company: 'Aptara',
      department: 'Human Resources',
      designation: 'HR Manager',
      joiningDate: `${prevY}-01-15`,
      monthlySalary: 28600,
      dailyRate: 1100,
      monthlyWorkingDays: 26,
      rateHistory: [{ effectiveDate: `${prevY}-01-15`, rate: 1100 }],
      weeklyOff: 'Sunday',
      status: 'Active',
      gender: 'female',
      avatarBg: '#FCE7F3',
      avatarSkin: '#ECC3A6',
      avatarHair: '#2A1E1C',
      avatarShirt: '#3B5998',
    },
    {
      id: 'EMP003',
      employeeId: 'EMP003',
      companyId: 'COMP001',
      name: 'Amit Kumar',
      photo: '',
      mobile: '+91 9811234567',
      email: 'amit.kumar@aptara.com',
      company: 'Aptara',
      department: 'Operations',
      designation: 'Team Coordinator',
      joiningDate: `${prevY}-03-10`,
      monthlySalary: 19500,
      dailyRate: 750,
      monthlyWorkingDays: 26,
      rateHistory: [{ effectiveDate: `${prevY}-03-10`, rate: 750 }],
      weeklyOff: 'Sunday',
      status: 'Active',
      gender: 'male',
      avatarBg: '#E0F2FE',
      avatarSkin: '#D9A382',
      avatarHair: '#1C1F26',
      avatarShirt: '#1E3A5F',
    },
    {
      id: 'EMP004',
      employeeId: 'EMP004',
      companyId: 'COMP001',
      name: 'Neha Singh',
      photo: '',
      mobile: '+91 9765432109',
      email: 'neha.singh@aptara.com',
      company: 'Aptara',
      department: 'Finance',
      designation: 'Payroll Analyst',
      joiningDate: `${prevY}-01-20`,
      monthlySalary: 24700,
      dailyRate: 950,
      monthlyWorkingDays: 26,
      rateHistory: [{ effectiveDate: `${prevY}-01-20`, rate: 950 }],
      weeklyOff: 'Sunday',
      status: 'Active',
      gender: 'female',
      avatarBg: '#EDE9FE',
      avatarSkin: '#EFC6AA',
      avatarHair: '#261C1B',
      avatarShirt: '#2563EB',
    },
    {
      id: 'EMP005',
      employeeId: 'EMP005',
      companyId: 'COMP001',
      name: 'Vikram Patel',
      photo: '',
      mobile: '+91 9845098765',
      email: 'vikram.patel@aptara.com',
      company: 'Aptara',
      department: 'QA',
      designation: 'QA Engineer',
      joiningDate: `${prevY}-05-01`,
      monthlySalary: 20800,
      dailyRate: 800,
      monthlyWorkingDays: 26,
      rateHistory: [{ effectiveDate: `${prevY}-05-01`, rate: 800 }],
      weeklyOff: 'Sunday',
      status: 'Inactive',
      gender: 'male',
      avatarBg: '#F1F5F9',
      avatarSkin: '#D8A181',
      avatarHair: '#242933',
      avatarShirt: '#475569',
    },
    {
      id: 'EMP006',
      employeeId: 'EMP006',
      companyId: 'COMP002',
      name: 'Rohit Verma',
      photo: '',
      mobile: '+91 9910223344',
      email: 'rohit@abctech.in',
      company: 'ABC Technologies',
      department: 'Engineering',
      designation: 'Backend Developer',
      joiningDate: '2023-05-01',
      monthlySalary: 23400,
      dailyRate: 900,
      monthlyWorkingDays: 26,
      rateHistory: [{ effectiveDate: '2023-05-01', rate: 900 }],
      weeklyOff: 'Sunday',
      status: 'Active',
      gender: 'male',
      avatarBg: '#DCFCE7',
      avatarSkin: '#DFAB8B',
      avatarHair: '#1E2229',
      avatarShirt: '#334155',
    },
    {
      id: 'EMP007',
      employeeId: 'EMP007',
      companyId: 'COMP003',
      name: 'Sneha Gupta',
      photo: '',
      mobile: '+91 9898112233',
      email: 'sneha@xyzsolutions.in',
      company: 'XYZ Solutions',
      department: 'Product & UI',
      designation: 'UI Designer',
      joiningDate: '2022-03-01',
      monthlySalary: 18200,
      dailyRate: 700,
      monthlyWorkingDays: 26,
      rateHistory: [{ effectiveDate: '2022-03-01', rate: 700 }],
      weeklyOff: 'Sunday',
      status: 'Active',
      gender: 'female',
      avatarBg: '#FEF3C7',
      avatarSkin: '#F0C7AD',
      avatarHair: '#31211E',
      avatarShirt: '#1D4ED8',
    },
  ];

  const shifts = buildDefaultShiftsForCompany('COMP001');
  const morningShift = shifts[0];
  const eveningShift = shifts[1];
  const nightShift = shifts[2];
  const customNehaShift = {
    shiftId: 'CSH_EMP004',
    companyId: 'COMP001',
    name: 'Finance Flex Shift',
    type: 'Custom Shift',
    startTime: '10:00',
    endTime: '19:00',
    breakDuration: 45,
    gracePeriod: 10,
    weeklyOff: ['Saturday', 'Sunday'],
    status: 'Active',
    notes: 'Custom finance team schedule (Sat & Sun off)',
  };

  // Assign distinct independent shift settings & history per employee
  const empShiftMap = new Map([
    [
      'EMP001',
      {
        assignedShift: buildEmployeeShiftAssignment(morningShift, {
          effectiveFrom: `${currentMonth}-01`,
          notes: 'Rahul individual morning schedule',
        }),
        shiftHistory: [
          {
            historyId: 'ESH_EMP001_1',
            employeeId: 'EMP001',
            employeeName: 'Rahul Chauhan',
            changeDate: `${prevMonth}-15`,
            effectiveFrom: `${prevMonth}-15`,
            effectiveUntil: `${prevMonth}-28`,
            previousShiftId: morningShift.shiftId,
            previousShiftName: 'Morning Shift',
            previousShiftTiming: '09:00 AM – 06:00 PM',
            newShiftId: eveningShift.shiftId,
            newShiftName: 'Evening Shift',
            newShiftType: 'Evening Shift',
            newShiftStartTime: '14:00',
            newShiftEndTime: '23:00',
            newShiftTiming: '02:00 PM – 11:00 PM',
            breakDuration: 60,
            gracePeriod: 15,
            weeklyOff: ['Sunday'],
            status: 'Active',
            notes: 'Temporary release coverage',
            createdAt: `${prevMonth}-15T09:00:00`,
          },
          {
            historyId: 'ESH_EMP001_2',
            employeeId: 'EMP001',
            employeeName: 'Rahul Chauhan',
            changeDate: `${currentMonth}-01`,
            effectiveFrom: `${currentMonth}-01`,
            effectiveUntil: '',
            previousShiftId: eveningShift.shiftId,
            previousShiftName: 'Evening Shift',
            previousShiftTiming: '02:00 PM – 11:00 PM',
            newShiftId: morningShift.shiftId,
            newShiftName: 'Morning Shift',
            newShiftType: 'Morning Shift',
            newShiftStartTime: '09:00',
            newShiftEndTime: '18:00',
            newShiftTiming: '09:00 AM – 06:00 PM',
            breakDuration: 60,
            gracePeriod: 15,
            weeklyOff: ['Sunday'],
            status: 'Active',
            notes: 'Moved back to Morning Shift',
            createdAt: `${currentMonth}-01T08:45:00`,
          },
        ],
      },
    ],
    [
      'EMP002',
      {
        assignedShift: buildEmployeeShiftAssignment(eveningShift, {
          effectiveFrom: `${prevMonth}-01`,
          notes: 'Priya individual evening shift',
        }),
        shiftHistory: [
          {
            historyId: 'ESH_EMP002_1',
            employeeId: 'EMP002',
            employeeName: 'Priya Sharma',
            changeDate: `${prevMonth}-01`,
            effectiveFrom: `${prevMonth}-01`,
            effectiveUntil: '',
            previousShiftId: morningShift.shiftId,
            previousShiftName: 'Morning Shift',
            previousShiftTiming: '09:00 AM – 06:00 PM',
            newShiftId: eveningShift.shiftId,
            newShiftName: 'Evening Shift',
            newShiftType: 'Evening Shift',
            newShiftStartTime: '14:00',
            newShiftEndTime: '23:00',
            newShiftTiming: '02:00 PM – 11:00 PM',
            breakDuration: 60,
            gracePeriod: 15,
            weeklyOff: ['Sunday'],
            status: 'Active',
            notes: 'HR evening desk shift',
            createdAt: `${prevMonth}-01T10:00:00`,
          },
        ],
      },
    ],
    [
      'EMP003',
      {
        assignedShift: buildEmployeeShiftAssignment(nightShift, {
          effectiveFrom: `${prevMonth}-01`,
          notes: 'Overnight operations coverage',
        }),
        shiftHistory: [
          {
            historyId: 'ESH_EMP003_1',
            employeeId: 'EMP003',
            employeeName: 'Amit Kumar',
            changeDate: `${prevMonth}-01`,
            effectiveFrom: `${prevMonth}-01`,
            effectiveUntil: '',
            previousShiftId: eveningShift.shiftId,
            previousShiftName: 'Evening Shift',
            previousShiftTiming: '02:00 PM – 11:00 PM',
            newShiftId: nightShift.shiftId,
            newShiftName: 'Night Shift',
            newShiftType: 'Night Shift',
            newShiftStartTime: '22:00',
            newShiftEndTime: '07:00',
            newShiftTiming: '10:00 PM – 07:00 AM',
            breakDuration: 60,
            gracePeriod: 15,
            weeklyOff: ['Sunday'],
            status: 'Active',
            notes: 'Assigned overnight Night Shift',
            createdAt: `${prevMonth}-01T18:00:00`,
          },
        ],
      },
    ],
    [
      'EMP004',
      {
        assignedShift: buildEmployeeShiftAssignment(customNehaShift, {
          effectiveFrom: `${prevMonth}-01`,
          notes: 'Custom finance schedule',
        }),
        shiftHistory: [
          {
            historyId: 'ESH_EMP004_1',
            employeeId: 'EMP004',
            employeeName: 'Neha Singh',
            changeDate: `${prevMonth}-01`,
            effectiveFrom: `${prevMonth}-01`,
            effectiveUntil: '',
            previousShiftId: morningShift.shiftId,
            previousShiftName: 'Morning Shift',
            previousShiftTiming: '09:00 AM – 06:00 PM',
            newShiftId: customNehaShift.shiftId,
            newShiftName: 'Finance Flex Shift',
            newShiftType: 'Custom Shift',
            newShiftStartTime: '10:00',
            newShiftEndTime: '19:00',
            newShiftTiming: '10:00 AM – 07:00 PM',
            breakDuration: 45,
            gracePeriod: 10,
            weeklyOff: ['Saturday', 'Sunday'],
            status: 'Active',
            notes: 'Custom timing for payroll closing team',
            createdAt: `${prevMonth}-01T09:15:00`,
          },
        ],
      },
    ],
  ]);

  employees.forEach((emp) => {
    const individual = empShiftMap.get(emp.id);
    if (individual) {
      emp.assignedShift = individual.assignedShift;
      emp.shiftHistory = individual.shiftHistory;
    } else {
      emp.assignedShift = buildEmployeeShiftAssignment(morningShift, {
        effectiveFrom: emp.joiningDate || `${prevY}-01-01`,
      });
      emp.shiftHistory = [];
    }
  });

  const morningSnap = createShiftSnapshot(morningShift);
  const shiftHistory = [
    {
      historyId: 'SH_SEED_1',
      companyId: 'COMP001',
      previousShiftId: 'SHIFT002',
      previousShiftName: 'Evening Shift',
      previousShiftTiming: '02:00 PM – 11:00 PM',
      newShiftId: 'SHIFT001',
      newShiftName: 'Morning Shift',
      newShiftTiming: '09:00 AM – 06:00 PM',
      changeDate: `${prevMonth}-01`,
      effectiveDate: `${prevMonth}-01`,
      notes: 'Default company fallback set to Morning Shift',
      createdAt: `${prevMonth}-01T08:30:00`,
    },
  ];

  const attendanceRecords = [];
  const aptaraActive = employees.filter(
    (e) => e.companyId === 'COMP001' && e.status === 'Active'
  );

  const buildSeededRecord = (companyId, empId, dateStr, status, checkIn, checkOut, shiftSnap, notes = '') => {
    const base = {
      id: `${companyId}_${empId}_${dateStr}`,
      attendanceId: `${companyId}_${empId}_${dateStr}`,
      companyId,
      employeeId: empId,
      date: dateStr,
      status,
      checkIn,
      checkOut,
      shiftSnapshot: { ...shiftSnap },
      notes,
      createdAt: `${dateStr}T09:00:00`,
      updatedAt: `${dateStr}T09:00:00`,
    };
    const ev = evaluateAttendanceAgainstShift(base, shiftSnap);
    return {
      ...base,
      punctualityStatus: ev.punctualityStatus,
      earlyByMinutes: ev.earlyByMinutes,
      workingMinutes: ev.workingMinutes,
      workingHours: ev.workingHours,
      overtimeMinutes: ev.overtimeMinutes,
      shortMinutes: ev.shortMinutes,
    };
  };

  const getTimesForShift = (snap, d, idx, status) => {
    if (status !== 'Present' && status !== 'Half Day') return { checkIn: '', checkOut: '' };
    if (snap.shiftId === 'SHIFT002') {
      // Evening: 02:00 PM – 11:00 PM
      if (status === 'Half Day') return { checkIn: '02:08 PM', checkOut: '06:30 PM' };
      if ((d + idx) % 5 === 0) return { checkIn: '02:28 PM', checkOut: '11:10 PM' };
      if ((d + idx) % 4 === 0) return { checkIn: '01:50 PM', checkOut: '11:55 PM' };
      return { checkIn: '02:05 PM', checkOut: (d + idx) % 7 === 0 ? '12:05 AM' : '11:05 PM' };
    }
    if (snap.shiftId === 'SHIFT003') {
      // Night (Overnight): 10:00 PM – 07:00 AM
      if (status === 'Half Day') return { checkIn: '10:05 PM', checkOut: '02:30 AM' };
      if ((d + idx) % 5 === 0) return { checkIn: '10:30 PM', checkOut: '07:10 AM' };
      if ((d + idx) % 4 === 0) return { checkIn: '09:48 PM', checkOut: '07:45 AM' };
      return { checkIn: '10:04 PM', checkOut: (d + idx) % 6 === 0 ? '08:05 AM' : '07:05 AM' };
    }
    if (snap.shiftId === 'CSH_EMP004') {
      // Custom: 10:00 AM – 07:00 PM
      if (status === 'Half Day') return { checkIn: '10:05 AM', checkOut: '02:30 PM' };
      if ((d + idx) % 5 === 0) return { checkIn: '10:22 AM', checkOut: '07:00 PM' };
      if ((d + idx) % 3 === 0) return { checkIn: '09:50 AM', checkOut: '07:50 PM' };
      return { checkIn: '10:04 AM', checkOut: '07:05 PM' };
    }
    // Morning: 09:00 AM – 06:00 PM
    if (status === 'Half Day') return { checkIn: '09:08 AM', checkOut: '01:35 PM' };
    if ((d + idx) % 5 === 0) return { checkIn: '09:32 AM', checkOut: '06:00 PM' };
    if ((d + idx) % 3 === 0) return { checkIn: '08:50 AM', checkOut: d % 2 === 0 ? '07:05 PM' : '06:10 PM' };
    return { checkIn: '09:06 AM', checkOut: (d + idx) % 6 === 0 ? '07:30 PM' : '06:05 PM' };
  };

  // Seed previous month historical attendance for Aptara active employees
  const prevMonthDays = new Date(prevY, prevM, 0).getDate();
  aptaraActive.forEach((emp, idx) => {
    const empSnap = createShiftSnapshot(emp.assignedShift);
    const offs = emp.assignedShift?.weeklyOff || ['Sunday'];
    for (let d = 1; d <= prevMonthDays; d += 1) {
      const dateStr = `${prevMonth}-${String(d).padStart(2, '0')}`;
      const weekday = getWeekdayName(dateStr);
      if (offs.includes(weekday)) continue;
      let status = 'Present';
      if ((d + idx) % 14 === 0) status = 'Absent';
      else if ((d + idx) % 9 === 0) status = 'Half Day';
      else if (d === 12 && idx === 1) status = 'Leave';
      else if (d === 26 && idx === 0) status = 'Holiday';

      const snap = emp.id === 'EMP001' && d >= 15 && d <= 28 ? createShiftSnapshot(eveningShift) : empSnap;
      const { checkIn, checkOut } = getTimesForShift(snap, d, idx, status);
      attendanceRecords.push(buildSeededRecord('COMP001', emp.id, dateStr, status, checkIn, checkOut, snap));
    }
  });

  // Seed current month attendance up to today
  const maxCurDay = Math.min(curDay, new Date(curY, curM, 0).getDate());
  aptaraActive.forEach((emp, idx) => {
    const empSnap = createShiftSnapshot(emp.assignedShift);
    const offs = emp.assignedShift?.weeklyOff || ['Sunday'];
    for (let d = 1; d <= maxCurDay; d += 1) {
      const dateStr = `${currentMonth}-${String(d).padStart(2, '0')}`;
      const weekday = getWeekdayName(dateStr);
      if (offs.includes(weekday)) continue;
      let status = 'Present';
      if (d === maxCurDay && idx === 2) status = 'Half Day';
      else if (d === maxCurDay && idx === 3) status = 'Absent';
      else if (d === 25) status = 'Holiday';
      else if ((d + idx) % 11 === 0) status = 'Half Day';
      else if ((d + idx) % 15 === 0) status = 'Absent';
      else if (d === 4 && idx === 0) status = 'Leave';

      const { checkIn, checkOut } = getTimesForShift(empSnap, d, idx, status);
      attendanceRecords.push(buildSeededRecord('COMP001', emp.id, dateStr, status, checkIn, checkOut, empSnap));
    }
  });

  // Historical attendance for Inactive companies (ABC Technologies & XYZ Solutions)
  [
    { companyId: 'COMP002', empId: 'EMP006', month: `${prevY - 1}-11` },
    { companyId: 'COMP003', empId: 'EMP007', month: '2023-02' },
  ].forEach((hist) => {
    for (let d = 1; d <= 20; d += 1) {
      const dateStr = `${hist.month}-${String(d).padStart(2, '0')}`;
      const status = d === 8 ? 'Half Day' : d === 14 ? 'Absent' : 'Present';
      attendanceRecords.push(
        buildSeededRecord(
          hist.companyId,
          hist.empId,
          dateStr,
          status,
          status === 'Absent' ? '' : '09:30 AM',
          status === 'Present' ? '06:00 PM' : status === 'Half Day' ? '01:30 PM' : '',
          morningSnap,
          'Historical record'
        )
      );
    }
  });

  const transactions = [
    {
      transactionId: 'TXN_SEED_1',
      transactionNumber: `TXN-${prevY}-0001`,
      companyId: 'COMP001',
      employeeId: 'EMP001',
      month: prevMonth,
      date: `${prevMonth}-28`,
      type: 'Salary Payment',
      amount: 18500,
      paymentMethod: 'Bank Transfer',
      status: 'Paid',
      description: 'Previous month full salary settlement',
    },
    {
      transactionId: 'TXN_SEED_2',
      transactionNumber: `TXN-${prevY}-0002`,
      companyId: 'COMP001',
      employeeId: 'EMP002',
      month: prevMonth,
      date: `${prevMonth}-28`,
      type: 'Salary Payment',
      amount: 25000,
      paymentMethod: 'Bank Transfer',
      status: 'Paid',
      description: 'Previous month salary payout',
    },
    {
      transactionId: 'TXN_SEED_3',
      transactionNumber: `TXN-${curY}-0003`,
      companyId: 'COMP001',
      employeeId: 'EMP001',
      month: currentMonth,
      date: `${currentMonth}-06`,
      type: 'Advance',
      amount: 2500,
      paymentMethod: 'UPI',
      status: 'Paid',
      description: 'Mid-month advance via UPI',
    },
    {
      transactionId: 'TXN_SEED_4',
      transactionNumber: `TXN-${curY}-0004`,
      companyId: 'COMP001',
      employeeId: 'EMP002',
      month: currentMonth,
      date: `${currentMonth}-10`,
      type: 'Salary Payment',
      amount: 8000,
      paymentMethod: 'Bank Transfer',
      status: 'Paid',
      description: 'Partial salary payout',
    },
    {
      transactionId: 'TXN_SEED_5',
      transactionNumber: `TXN-${curY}-0005`,
      companyId: 'COMP001',
      employeeId: '',
      month: currentMonth,
      date: `${currentMonth}-05`,
      type: 'Monthly Expense',
      amount: 4200,
      paymentMethod: 'UPI',
      status: 'Completed',
      description: 'Office internet & refreshments',
    },
    {
      transactionId: 'TXN_SEED_6',
      transactionNumber: `TXN-${prevY - 1}-0006`,
      companyId: 'COMP002',
      employeeId: 'EMP006',
      month: `${prevY - 1}-11`,
      date: `${prevY - 1}-11-30`,
      type: 'Salary Payment',
      amount: 16650,
      paymentMethod: 'Bank Transfer',
      status: 'Paid',
      description: 'ABC Technologies historical payout',
    },
    {
      transactionId: 'TXN_SEED_7',
      transactionNumber: 'TXN-2023-0007',
      companyId: 'COMP003',
      employeeId: 'EMP007',
      month: '2023-02',
      date: '2023-02-28',
      type: 'Salary Payment',
      amount: 12950,
      paymentMethod: 'Cash',
      status: 'Paid',
      description: 'XYZ Solutions historical payout',
    },
  ];

  return {
    companies,
    currentCompanyId: 'COMP001',
    employees,
    attendanceRecords,
    transactions,
    shifts,
    activeShiftId: 'SHIFT001',
    shiftHistory,
    policy: { ...DEFAULT_POLICY },
    settings: { ...DEFAULT_SETTINGS },
    counters: {
      company: 4,
      employee: 8,
      transaction: 8,
      shift: 4,
    },
  };
}

function migrateFromV3(v3Raw) {
  const v3 = JSON.parse(v3Raw);
  const v3Emps = Array.isArray(v3.employees) ? v3.employees : [];
  const v3Att = Array.isArray(v3.attendanceRecords) ? v3.attendanceRecords : [];
  const v3Pay = Array.isArray(v3.payments) ? v3.payments : [];

  if (v3Emps.length === 0 && v3Att.length === 0 && v3Pay.length === 0) {
    return buildInitialSaaSPreview();
  }

  const companyName = v3Emps[0]?.company || 'Aptara';
  const companyId = 'COMP001';
  const defaultJoin = v3Emps[0]?.joiningDate || getTodayISO();

  const company = {
    companyId,
    name: companyName,
    logo: '',
    brandColor: '#1668E3',
    location: 'India',
    address: '',
    department: v3Emps[0]?.department || 'Operations',
    designation: v3Emps[0]?.designation || 'Admin',
    employmentType: 'Full-Time',
    joiningDate: defaultJoin,
    leavingDate: '',
    status: 'Active',
    monthlySalary: Number(v3Emps[0]?.dailyRate || 800) * 26,
    dailySalary: Number(v3Emps[0]?.dailyRate || 800),
    salaryType: 'Monthly',
    salaryPaymentDate: '5',
    workingDaysPerMonth: 26,
    salaryNotes: 'Migrated from existing LocalStorage workspace',
    offerLetterReceived: 'Yes',
    offerLetterFile: null,
    offerLetterDate: defaultJoin,
    offerLetterNotes: '',
    documents: {
      appointmentLetter: null,
      relievingLetter: null,
      experienceLetter: null,
      otherDocuments: null,
    },
  };

  const employees = v3Emps.map((e) => ({
    ...e,
    employeeId: e.id,
    companyId,
    monthlySalary: Number(e.dailyRate || 0) * Number(e.monthlyWorkingDays || 26),
  }));

  const migratedShifts = buildDefaultShiftsForCompany(companyId);
  const migratedMorningSnap = createShiftSnapshot(migratedShifts[0]);

  const attendanceRecords = v3Att.map((r) => ({
    ...r,
    companyId,
    attendanceId: `${companyId}_${r.employeeId}_${r.date}`,
    id: `${companyId}_${r.employeeId}_${r.date}`,
    shiftSnapshot: r.shiftSnapshot || { ...migratedMorningSnap },
    createdAt: r.createdAt || `${r.date}T09:00:00`,
    updatedAt: r.updatedAt || `${r.date}T09:00:00`,
  }));

  const transactions = v3Pay.map((p, idx) => ({
    transactionId: p.id || `TXN_MIG_${idx + 1}`,
    transactionNumber: `TXN-MIG-${String(idx + 1).padStart(4, '0')}`,
    companyId,
    employeeId: p.employeeId || '',
    month: p.month || (p.date ? p.date.slice(0, 7) : getCurrentMonthKey()),
    date: p.date || getTodayISO(),
    type: p.type || 'Salary Payment',
    amount: Number(p.amount || 0),
    paymentMethod: p.paymentMethod || 'Bank Transfer',
    status: 'Paid',
    description: p.note || 'Migrated payment record',
  }));

  return {
    companies: [company],
    currentCompanyId: companyId,
    employees,
    attendanceRecords,
    transactions,
    shifts: migratedShifts,
    activeShiftId: migratedShifts[0].shiftId,
    shiftHistory: [],
    policy: { ...DEFAULT_POLICY, ...(v3.policy || {}) },
    settings: { ...DEFAULT_SETTINGS },
    counters: {
      company: 2,
      employee: Number(v3.idCounter || employees.length + 1),
      transaction: transactions.length + 1,
      shift: migratedShifts.length + 1,
    },
  };
}

export function loadSaaSState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      const currentCompanyId =
        parsed.currentCompanyId || parsed.companies?.[0]?.companyId || '';
      const hasShifts = Array.isArray(parsed.shifts) && parsed.shifts.length > 0;
      const shifts = hasShifts
        ? parsed.shifts
        : buildDefaultShiftsForCompany(currentCompanyId || 'COMP001');
      const activeShiftId =
        parsed.activeShiftId && shifts.some((s) => s.shiftId === parsed.activeShiftId)
          ? parsed.activeShiftId
          : shifts.find((s) => s.status === 'Active')?.shiftId || shifts[0]?.shiftId || '';
      const defaultShift =
        shifts.find((s) => s.shiftId === activeShiftId) || shifts[0] || null;
      const employees = (Array.isArray(parsed.employees) ? parsed.employees : []).map((emp) => ({
        ...emp,
        assignedShift:
          emp.assignedShift ||
          (defaultShift
            ? buildEmployeeShiftAssignment(defaultShift, {
                effectiveFrom: emp.joiningDate || getTodayISO(),
              })
            : null),
        shiftHistory: Array.isArray(emp.shiftHistory) ? emp.shiftHistory : [],
      }));

      const attendanceRecords = (
        Array.isArray(parsed.attendanceRecords) ? parsed.attendanceRecords : []
      ).map((rec) => {
        if (!rec || typeof rec !== 'object') return rec;
        const {
          latitude: _lat,
          longitude: _lng,
          accuracy: _acc,
          address: _addr,
          mapsUrl: _maps,
          locationCapturedAt: _locAt,
          locationStatus: _locSt,
          locationError: _locErr,
          checkInLocation: _inLoc,
          checkOutLocation: _outLoc,
          lateByMinutes: _lateBy,
          lateCheckoutMinutes: _lateOut,
          ...cleanRec
        } = rec;
        return {
          ...cleanRec,
          status: cleanRec.status === 'Late' ? 'Present' : cleanRec.status,
          punctualityStatus:
            cleanRec.punctualityStatus === 'Late'
              ? 'On Time'
              : cleanRec.punctualityStatus,
        };
      });

      const { captureGpsOnMark: _dropGps, ...cleanParsedSettings } =
        parsed.settings || {};

      return {
        companies: Array.isArray(parsed.companies) ? parsed.companies : [],
        currentCompanyId,
        employees,
        attendanceRecords,
        transactions: Array.isArray(parsed.transactions) ? parsed.transactions : [],
        shifts,
        activeShiftId,
        shiftHistory: Array.isArray(parsed.shiftHistory) ? parsed.shiftHistory : [],
        policy: { ...DEFAULT_POLICY, ...(parsed.policy || {}) },
        settings: { ...DEFAULT_SETTINGS, ...cleanParsedSettings },
        counters: {
          company: Number(parsed.counters?.company || 1),
          employee: Number(parsed.counters?.employee || 1),
          transaction: Number(parsed.counters?.transaction || 1),
          shift: Number(parsed.counters?.shift || shifts.length + 1),
        },
      };
    }

    const v3Raw = localStorage.getItem(PREV_STORAGE_KEY);
    if (v3Raw) {
      const migrated = migrateFromV3(v3Raw);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(migrated));
      return migrated;
    }

    const preview = buildInitialSaaSPreview();
    localStorage.setItem(STORAGE_KEY, JSON.stringify(preview));
    return preview;
  } catch {
    return buildInitialSaaSPreview();
  }
}

export function saveSaaSState(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error:
        err?.name === 'QuotaExceededError'
          ? 'Storage limit reached — remove large uploaded files to keep saving.'
          : 'Failed to save changes to LocalStorage.',
    };
  }
}

export function loadUIState(fallback) {
  try {
    const raw = localStorage.getItem(UI_STATE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return {
      ...fallback,
      ...parsed,
      dateFilter: parsed?.dateFilter
        ? { ...fallback.dateFilter, ...parsed.dateFilter }
        : fallback.dateFilter,
    };
  } catch {
    return fallback;
  }
}

export function saveUIState(uiState) {
  try {
    localStorage.setItem(UI_STATE_KEY, JSON.stringify(uiState));
  } catch {
    // Ignore UI state persistence errors
  }
}

export function resetToPreviewState() {
  const preview = buildInitialSaaSPreview();
  saveSaaSState(preview);
  return preview;
}

export function clearAllSaaSData() {
  const empty = buildEmptySaaSState();
  saveSaaSState(empty);
  return empty;
}
