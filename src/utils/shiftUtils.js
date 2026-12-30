/**
 * Smart Shift Management & Automatic Attendance Calculation Engine.
 *
 * - Stores shift start/end internally in 24-hour "HH:mm" format for reliable math.
 * - Formats and displays all times in 12-hour AM/PM format.
 * - Correctly handles overnight shifts (e.g. 10:00 PM -> 07:00 AM).
 * - Creates immutable shift snapshots so changing the active shift never mutates
 *   historical attendance records.
 */

export const SHIFT_TYPES = [
  'Morning Shift',
  'Evening Shift',
  'Night Shift',
  'Custom Shift',
];

export const WEEKDAY_OPTIONS = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];

export const SHIFT_PRESETS = {
  'Morning Shift': {
    name: 'Morning Shift',
    type: 'Morning Shift',
    startTime: '09:00',
    endTime: '18:00',
    breakDuration: 60,
    gracePeriod: 15,
    weeklyOff: ['Sunday'],
    color: '#10B981',
  },
  'Evening Shift': {
    name: 'Evening Shift',
    type: 'Evening Shift',
    startTime: '14:00',
    endTime: '23:00',
    breakDuration: 60,
    gracePeriod: 15,
    weeklyOff: ['Sunday'],
    color: '#F59E0B',
  },
  'Night Shift': {
    name: 'Night Shift',
    type: 'Night Shift',
    startTime: '22:00',
    endTime: '07:00',
    breakDuration: 60,
    gracePeriod: 15,
    weeklyOff: ['Sunday'],
    color: '#6366F1',
  },
  'Custom Shift': {
    name: 'Custom Shift',
    type: 'Custom Shift',
    startTime: '10:00',
    endTime: '19:00',
    breakDuration: 45,
    gracePeriod: 10,
    weeklyOff: ['Sunday'],
    color: '#2563EB',
  },
};

export const SHIFT_TYPE_META = {
  'Morning Shift': {
    label: 'Morning',
    accent: 'from-emerald-500 to-teal-600',
    badge:
      'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800',
    dot: '#10B981',
  },
  'Evening Shift': {
    label: 'Evening',
    accent: 'from-amber-500 to-orange-600',
    badge:
      'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800',
    dot: '#F59E0B',
  },
  'Night Shift': {
    label: 'Night',
    accent: 'from-indigo-500 to-blue-700',
    badge:
      'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800',
    dot: '#6366F1',
  },
  'Custom Shift': {
    label: 'Custom',
    accent: 'from-blue-500 to-cyan-600',
    badge:
      'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-800',
    dot: '#2563EB',
  },
};

export const PUNCTUALITY_META = {
  Early: {
    label: 'Early',
    badge:
      'bg-cyan-50 text-cyan-700 border-cyan-200 dark:bg-cyan-950/60 dark:text-cyan-300 dark:border-cyan-800',
    dot: '#06B6D4',
    color: '#06B6D4',
  },
  'On Time': {
    label: 'On Time',
    badge:
      'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800',
    dot: '#10B981',
    color: '#10B981',
  },
  Late: {
    label: 'Late',
    badge:
      'bg-orange-50 text-orange-700 border-orange-200 dark:bg-orange-950/60 dark:text-orange-300 dark:border-orange-800',
    dot: '#F97316',
    color: '#F97316',
  },
};

/**
 * Parse either 12-hour ("09:15 AM", "10:00 PM") or 24-hour ("22:00", "09:15")
 * time strings into minutes since midnight [0..1439]. Returns null if invalid.
 */
export function parseTimeToMinutes(value) {
  if (value === null || value === undefined) return null;
  const raw = String(value).trim().toUpperCase();
  if (!raw) return null;

  // Match 12-hour format with AM/PM (allows optional seconds & flexible spacing)
  const match12 = raw.match(/^(\d{1,2}):(\d{2})(?::\d{2})?\s*(AM|PM)$/);
  if (match12) {
    let h = Number(match12[1]);
    const m = Number(match12[2]);
    const meridiem = match12[3];
    if (h < 1 || h > 12 || m < 0 || m > 59) return null;
    if (meridiem === 'AM') {
      h = h === 12 ? 0 : h;
    } else {
      h = h === 12 ? 12 : h + 12;
    }
    return h * 60 + m;
  }

  // Match 24-hour format
  const match24 = raw.match(/^(\d{1,2}):(\d{2})(?::\d{2})?$/);
  if (match24) {
    const h = Number(match24[1]);
    const m = Number(match24[2]);
    if (h < 0 || h > 23 || m < 0 || m > 59) return null;
    return h * 60 + m;
  }

  return null;
}

export function minutesTo24h(minutes) {
  if (minutes === null || minutes === undefined || Number.isNaN(Number(minutes))) {
    return '';
  }
  const normalized = ((Math.round(Number(minutes)) % 1440) + 1440) % 1440;
  const h = Math.floor(normalized / 60);
  const m = normalized % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function minutesTo12h(minutes) {
  if (minutes === null || minutes === undefined || Number.isNaN(Number(minutes))) {
    return '—';
  }
  const normalized = ((Math.round(Number(minutes)) % 1440) + 1440) % 1440;
  const h24 = Math.floor(normalized / 60);
  const m = normalized % 60;
  const meridiem = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${String(h12).padStart(2, '0')}:${String(m).padStart(2, '0')} ${meridiem}`;
}

export function formatTimeDisplay12h(value) {
  const mins = parseTimeToMinutes(value);
  if (mins === null) return value ? String(value) : '—';
  return minutesTo12h(mins);
}

export function parse24hToParts(hhmm) {
  const mins = parseTimeToMinutes(hhmm);
  if (mins === null) return { hour: '09', minute: '00', meridiem: 'AM' };
  const h24 = Math.floor(mins / 60);
  const m = mins % 60;
  const meridiem = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return {
    hour: String(h12).padStart(2, '0'),
    minute: String(m).padStart(2, '0'),
    meridiem,
  };
}

export function partsTo24h(hour, minute, meridiem) {
  let h = Number(hour);
  const m = Number(minute);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return '09:00';
  h = Math.max(1, Math.min(12, Math.round(h)));
  const safeM = Math.max(0, Math.min(59, Math.round(m)));
  if (String(meridiem).toUpperCase() === 'AM') {
    h = h === 12 ? 0 : h;
  } else {
    h = h === 12 ? 12 : h + 12;
  }
  return `${String(h).padStart(2, '0')}:${String(safeM).padStart(2, '0')}`;
}

export function partsTo12h(hour, minute, meridiem) {
  const hhmm = partsTo24h(hour, minute, meridiem);
  return formatTimeDisplay12h(hhmm);
}

export function formatDurationHM(totalMinutes) {
  const mins = Math.max(0, Math.round(Number(totalMinutes || 0)));
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

export function formatHoursCompact(totalMinutes) {
  const mins = Math.max(0, Math.round(Number(totalMinutes || 0)));
  const hours = mins / 60;
  if (hours === 0) return '0h';
  return Number.isInteger(hours) ? `${hours}h` : `${hours.toFixed(1)}h`;
}

export function normalizeWeeklyOff(weeklyOff) {
  if (Array.isArray(weeklyOff)) {
    return weeklyOff.filter((d) => WEEKDAY_OPTIONS.includes(d));
  }
  if (typeof weeklyOff === 'string' && weeklyOff.trim()) {
    return weeklyOff
      .split(',')
      .map((s) => s.trim())
      .filter((d) => WEEKDAY_OPTIONS.includes(d));
  }
  return ['Sunday'];
}

export function isOvernightShift(shift) {
  if (!shift) return false;
  const startMins = parseTimeToMinutes(shift.startTime);
  const endMins = parseTimeToMinutes(shift.endTime);
  if (startMins === null || endMins === null) return false;
  return endMins <= startMins;
}

export function getShiftDurationBreakdown(shift) {
  if (!shift) {
    return {
      startMinutes: 540,
      endMinutes: 1080,
      grossMinutes: 540,
      breakMinutes: 60,
      expectedWorkMinutes: 480,
      expectedWorkHours: 8,
      isOvernight: false,
      start12h: '09:00 AM',
      end12h: '06:00 PM',
    };
  }
  const startMinutes = parseTimeToMinutes(shift.startTime) ?? 540;
  const endMinutes = parseTimeToMinutes(shift.endTime) ?? 1080;
  const overnight = endMinutes <= startMinutes;
  const grossMinutes = overnight
    ? 1440 - startMinutes + endMinutes
    : endMinutes - startMinutes;
  const breakMinutes = Math.max(0, Math.round(Number(shift.breakDuration || 0)));
  const expectedWorkMinutes = Math.max(0, grossMinutes - breakMinutes);
  return {
    startMinutes,
    endMinutes,
    grossMinutes,
    breakMinutes,
    expectedWorkMinutes,
    expectedWorkHours: Math.round((expectedWorkMinutes / 60) * 100) / 100,
    isOvernight: overnight,
    start12h: minutesTo12h(startMinutes),
    end12h: minutesTo12h(endMinutes),
  };
}

export function formatShiftTimingLabel(shift) {
  if (!shift) return '—';
  const info = getShiftDurationBreakdown(shift);
  return `${info.start12h} – ${info.end12h}${info.isOvernight ? ' (+1d)' : ''}`;
}

export function isDateWeeklyOffForShift(weekdayName, shift) {
  if (!weekdayName || !shift) return false;
  const offs = normalizeWeeklyOff(shift.weeklyOff);
  return offs.includes(weekdayName);
}

/**
 * Signed delta in minutes wrapped to [-720, +720], ideal for comparing
 * actual check-in/out times against shift start/end across midnight.
 */
function wrappedDeltaMinutes(actualMins, targetMins) {
  let diff = actualMins - targetMins;
  while (diff > 720) diff -= 1440;
  while (diff < -720) diff += 1440;
  return diff;
}

/**
 * Build an immutable snapshot of a shift to attach directly to an attendance record.
 * Guarantees changing the active shift later never alters historical records.
 */
export function createShiftSnapshot(shift) {
  if (!shift) return null;
  const breakdown = getShiftDurationBreakdown(shift);
  return {
    shiftId: shift.shiftId || shift.id || '',
    name: shift.name || 'Standard Shift',
    type: shift.type || 'Custom Shift',
    startTime: minutesTo24h(breakdown.startMinutes),
    endTime: minutesTo24h(breakdown.endMinutes),
    start12h: breakdown.start12h,
    end12h: breakdown.end12h,
    breakDuration: breakdown.breakMinutes,
    gracePeriod: Math.max(0, Math.round(Number(shift.gracePeriod ?? 15))),
    weeklyOff: normalizeWeeklyOff(shift.weeklyOff),
    isOvernight: breakdown.isOvernight,
    expectedWorkMinutes: breakdown.expectedWorkMinutes,
    capturedAt: new Date().toISOString(),
  };
}

export function getActiveShiftForCompany(shifts = [], companyId = '', activeShiftId = '') {
  const list = Array.isArray(shifts) ? shifts : [];
  if (list.length === 0) return null;

  if (activeShiftId) {
    const exact = list.find((s) => s.shiftId === activeShiftId);
    if (exact) return exact;
  }
  const companyActive = list.find(
    (s) => (!companyId || !s.companyId || s.companyId === companyId) && s.status === 'Active'
  );
  if (companyActive) return companyActive;

  return list.find((s) => s.status === 'Active') || list[0] || null;
}

export function getShiftById(shifts = [], shiftId = '') {
  if (!shiftId) return null;
  return (shifts || []).find((s) => s.shiftId === shiftId) || null;
}

/**
 * Evaluates a single attendance record against its saved shiftSnapshot (or fallback shift).
 * Correctly computes Early / On Time / Late, working hours (with overnight support),
 * overtime, and short working hours.
 */
export function evaluateAttendanceAgainstShift(record, fallbackShift = null) {
  const effectiveShift = record?.shiftSnapshot || fallbackShift;
  const breakdown = getShiftDurationBreakdown(effectiveShift);
  const gracePeriod = Math.max(
    0,
    Math.round(Number(effectiveShift?.gracePeriod ?? 15))
  );

  const base = {
    shiftSnapshot: effectiveShift ? createShiftSnapshotFromExisting(effectiveShift) : null,
    shiftName: effectiveShift?.name || 'Standard Shift',
    shiftType: effectiveShift?.type || 'Morning Shift',
    shiftTiming: `${breakdown.start12h} – ${breakdown.end12h}`,
    shiftStart12h: breakdown.start12h,
    shiftEnd12h: breakdown.end12h,
    isOvernight: breakdown.isOvernight,
    breakDuration: breakdown.breakMinutes,
    gracePeriod,
    expectedWorkMinutes: breakdown.expectedWorkMinutes,
    expectedWorkHours: breakdown.expectedWorkHours,
    punctualityStatus: '', // 'Early' | 'On Time' | 'Late' | ''
    earlyByMinutes: 0,
    lateByMinutes: 0,
    grossWorkedMinutes: 0,
    breakDeductedMinutes: 0,
    workingMinutes: 0,
    workingHours: 0,
    overtimeMinutes: 0,
    shortMinutes: 0,
    earlyCheckoutMinutes: 0,
    lateCheckoutMinutes: 0,
    isLate: false,
    isEarly: false,
    isOnTime: false,
    isOvertime: false,
    isShortHours: false,
  };

  if (!record) return base;

  const isWorkingStatus =
    record.status === 'Present' || record.status === 'Half Day' || record.status === 'Late';
  if (!isWorkingStatus) {
    return base;
  }

  const checkInMins = parseTimeToMinutes(record.checkIn);
  const checkOutMins = parseTimeToMinutes(record.checkOut);

  // 1. Check-in punctuality comparison (Early / On Time / Late)
  if (checkInMins !== null) {
    const deltaIn = wrappedDeltaMinutes(checkInMins, breakdown.startMinutes);
    if (deltaIn < 0) {
      base.punctualityStatus = 'Early';
      base.earlyByMinutes = Math.abs(deltaIn);
      base.isEarly = true;
    } else if (deltaIn <= gracePeriod) {
      base.punctualityStatus = 'On Time';
      base.isOnTime = true;
    } else {
      base.punctualityStatus = 'Late';
      base.lateByMinutes = deltaIn;
      base.isLate = true;
    }
  } else if (record.punctualityStatus) {
    base.punctualityStatus = record.punctualityStatus;
    base.isLate = record.punctualityStatus === 'Late';
    base.isEarly = record.punctualityStatus === 'Early';
    base.isOnTime = record.punctualityStatus === 'On Time';
  }

  // 2. Working hours, break deduction, overtime & short hours (handles overnight)
  if (checkInMins !== null && checkOutMins !== null) {
    let gross = checkOutMins - checkInMins;
    if (gross < 0) gross += 1440; // Overnight rollover across midnight
    // Avoid turning a quick same-minute double tap into 24 hours
    if (gross >= 1440) gross = 0;

    // Deduct break only when worked duration clearly exceeds a meaningful shift block
    const deductBreak =
      breakdown.breakMinutes > 0 && gross > breakdown.breakMinutes + 60
        ? breakdown.breakMinutes
        : 0;
    const net = Math.max(0, gross - deductBreak);

    base.grossWorkedMinutes = gross;
    base.breakDeductedMinutes = deductBreak;
    base.workingMinutes = net;
    base.workingHours = Math.round((net / 60) * 100) / 100;

    const targetMinutes =
      record.status === 'Half Day'
        ? Math.round(breakdown.expectedWorkMinutes / 2)
        : breakdown.expectedWorkMinutes;

    if (net > targetMinutes) {
      base.overtimeMinutes = net - targetMinutes;
      base.isOvertime = base.overtimeMinutes > 0;
    } else if (net < targetMinutes) {
      base.shortMinutes = targetMinutes - net;
      base.isShortHours = base.shortMinutes > 0;
    }

    // Compare check-out time directly against shift end time
    const deltaOut = wrappedDeltaMinutes(checkOutMins, breakdown.endMinutes);
    if (deltaOut < 0) {
      base.earlyCheckoutMinutes = Math.abs(deltaOut);
    } else if (deltaOut > 0) {
      base.lateCheckoutMinutes = deltaOut;
    }
  }

  return base;
}

function createShiftSnapshotFromExisting(shift) {
  const breakdown = getShiftDurationBreakdown(shift);
  return {
    shiftId: shift.shiftId || shift.id || '',
    name: shift.name || 'Standard Shift',
    type: shift.type || 'Custom Shift',
    startTime: minutesTo24h(breakdown.startMinutes),
    endTime: minutesTo24h(breakdown.endMinutes),
    start12h: breakdown.start12h,
    end12h: breakdown.end12h,
    breakDuration: breakdown.breakMinutes,
    gracePeriod: Math.max(0, Math.round(Number(shift.gracePeriod ?? 15))),
    weeklyOff: normalizeWeeklyOff(shift.weeklyOff),
    isOvernight: breakdown.isOvernight,
    expectedWorkMinutes: breakdown.expectedWorkMinutes,
    capturedAt: shift.capturedAt || null,
  };
}

export function validateShiftInput(data) {
  const errors = {};
  const name = String(data.name || '').trim();
  if (!name) {
    errors.name = 'Shift name is required.';
  } else if (name.length < 2) {
    errors.name = 'Shift name must be at least 2 characters.';
  }

  const startMins = parseTimeToMinutes(data.startTime);
  const endMins = parseTimeToMinutes(data.endTime);
  if (startMins === null) {
    errors.startTime = 'Select a valid shift start time.';
  }
  if (endMins === null) {
    errors.endTime = 'Select a valid shift end time.';
  }
  if (startMins !== null && endMins !== null && startMins === endMins) {
    errors.endTime = 'Start and end time cannot be identical.';
  }

  const breakVal = Number(data.breakDuration);
  if (Number.isNaN(breakVal) || breakVal < 0 || breakVal > 300) {
    errors.breakDuration = 'Break duration must be between 0 and 300 minutes.';
  } else if (startMins !== null && endMins !== null && startMins !== endMins) {
    const gross = endMins <= startMins ? 1440 - startMins + endMins : endMins - startMins;
    if (breakVal >= gross) {
      errors.breakDuration = 'Break duration must be shorter than total shift duration.';
    }
  }

  const graceVal = Number(data.gracePeriod);
  if (Number.isNaN(graceVal) || graceVal < 0 || graceVal > 180) {
    errors.gracePeriod = 'Grace period must be between 0 and 180 minutes.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function generateNextShiftId(shifts = [], counter = 1) {
  let maxNum = counter - 1;
  for (const s of shifts || []) {
    const match = String(s.shiftId || '').match(/(\d+)$/);
    if (match) {
      const n = Number(match[1]);
      if (n > maxNum) maxNum = n;
    }
  }
  return `SHIFT${String(maxNum + 1).padStart(3, '0')}`;
}

export function buildDefaultShiftsForCompany(companyId = 'COMP001') {
  const now = new Date().toISOString();
  return [
    {
      shiftId: 'SHIFT001',
      companyId,
      name: 'Morning Shift',
      type: 'Morning Shift',
      startTime: '09:00',
      endTime: '18:00',
      breakDuration: 60,
      gracePeriod: 15,
      weeklyOff: ['Sunday'],
      status: 'Active',
      notes: 'Standard daytime shift (8h net working hours)',
      createdAt: now,
      updatedAt: now,
    },
    {
      shiftId: 'SHIFT002',
      companyId,
      name: 'Evening Shift',
      type: 'Evening Shift',
      startTime: '14:00',
      endTime: '23:00',
      breakDuration: 60,
      gracePeriod: 15,
      weeklyOff: ['Sunday'],
      status: 'Active',
      notes: 'Afternoon to late evening operations shift',
      createdAt: now,
      updatedAt: now,
    },
    {
      shiftId: 'SHIFT003',
      companyId,
      name: 'Night Shift',
      type: 'Night Shift',
      startTime: '22:00',
      endTime: '07:00',
      breakDuration: 60,
      gracePeriod: 15,
      weeklyOff: ['Sunday'],
      status: 'Active',
      notes: 'Overnight shift spanning midnight (automatic next-day calculation)',
      createdAt: now,
      updatedAt: now,
    },
  ];
}

/**
 * Builds a normalized per-employee shift assignment object with effective date range.
 */
export function buildEmployeeShiftAssignment(shiftInput, overrides = {}) {
  const breakdown = getShiftDurationBreakdown(shiftInput);
  const now = new Date().toISOString();
  return {
    assignmentId:
      overrides.assignmentId ||
      shiftInput.assignmentId ||
      `ESA_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
    shiftId: shiftInput.shiftId || `CSH_${Date.now()}`,
    name: String(shiftInput.name || 'Custom Shift').trim(),
    type: shiftInput.type || 'Custom Shift',
    startTime: minutesTo24h(breakdown.startMinutes),
    endTime: minutesTo24h(breakdown.endMinutes),
    start12h: breakdown.start12h,
    end12h: breakdown.end12h,
    breakDuration: breakdown.breakMinutes,
    gracePeriod: Math.max(0, Math.round(Number(shiftInput.gracePeriod ?? 15))),
    weeklyOff: normalizeWeeklyOff(shiftInput.weeklyOff),
    effectiveFrom: overrides.effectiveFrom ?? shiftInput.effectiveFrom ?? now.slice(0, 10),
    effectiveUntil: overrides.effectiveUntil ?? shiftInput.effectiveUntil ?? '',
    status: overrides.status ?? shiftInput.status ?? 'Active',
    isOvernight: breakdown.isOvernight,
    expectedWorkMinutes: breakdown.expectedWorkMinutes,
    notes: String(overrides.notes ?? shiftInput.notes ?? '').trim(),
    updatedAt: now,
  };
}

/**
 * Checks whether an ISO date falls within an optional [effectiveFrom, effectiveUntil] range.
 */
export function isDateInShiftRange(dateISO, shiftObj) {
  if (!dateISO || !shiftObj) return true;
  const from = shiftObj.effectiveFrom || '';
  const until = shiftObj.effectiveUntil || '';
  if (from && dateISO < from) return false;
  if (until && dateISO > until) return false;
  return true;
}

/**
 * Resolves the exact shift applicable to an individual employee on a given date.
 * Order of precedence:
 * 1. employee.assignedShift if dateISO falls within its [effectiveFrom, effectiveUntil] range
 *    (respects Inactive status so deactivating a shift does not silently resurrect an older shift).
 * 2. Latest entry in employee.shiftHistory whose [effectiveFrom, effectiveUntil] covers dateISO.
 * 3. Previous shift details stored in the earliest shiftHistory entry strictly after dateISO
 *    (so switching Rahul from Morning to Evening effective Jan 01 keeps Dec 30 on Morning).
 * 4. Active shift for employee's company from globalShifts (only if employee has no assigned shift).
 */
export function getEffectiveShiftForEmployee(
  employee,
  dateISO = '',
  globalShifts = [],
  activeShiftId = ''
) {
  const assigned = employee?.assignedShift;
  if (assigned) {
    if (!dateISO || isDateInShiftRange(dateISO, assigned)) {
      return assigned;
    }
  }

  const history = Array.isArray(employee?.shiftHistory) ? employee.shiftHistory : [];
  if (dateISO && history.length > 0) {
    const matchingNew = history
      .filter((h) => h && h.newShiftStartTime && h.newShiftEndTime)
      .filter((h) =>
        isDateInShiftRange(dateISO, {
          effectiveFrom: h.effectiveFrom || h.changeDate,
          effectiveUntil: h.effectiveUntil || '',
        })
      )
      .sort((a, b) => {
        const cmp = (b.effectiveFrom || b.changeDate || '').localeCompare(
          a.effectiveFrom || a.changeDate || ''
        );
        if (cmp !== 0) return cmp;
        return (b.createdAt || '').localeCompare(a.createdAt || '');
      });

    if (matchingNew.length > 0) {
      const hit = matchingNew[0];
      return buildEmployeeShiftAssignment({
        shiftId: hit.newShiftId || '',
        name: hit.newShiftName || 'Custom Shift',
        type: hit.newShiftType || 'Custom Shift',
        startTime: hit.newShiftStartTime,
        endTime: hit.newShiftEndTime,
        breakDuration: hit.breakDuration ?? 60,
        gracePeriod: hit.gracePeriod ?? 15,
        weeklyOff: hit.weeklyOff || ['Sunday'],
        effectiveFrom: hit.effectiveFrom || hit.changeDate,
        effectiveUntil: hit.effectiveUntil || '',
        status: hit.status || 'Active',
      });
    }

    // If dateISO is strictly before a scheduled shift change, resolve back to the
    // previous shift captured on the earliest change after dateISO.
    const upcoming = history
      .filter(
        (h) =>
          h &&
          (h.effectiveFrom || h.changeDate || '') > dateISO &&
          h.previousShiftStartTime &&
          h.previousShiftEndTime
      )
      .sort((a, b) =>
        (a.effectiveFrom || a.changeDate || '').localeCompare(
          b.effectiveFrom || b.changeDate || ''
        )
      );

    if (upcoming.length > 0) {
      const nextChange = upcoming[0];
      return buildEmployeeShiftAssignment({
        shiftId: nextChange.previousShiftId || '',
        name: nextChange.previousShiftName || 'Previous Shift',
        type: nextChange.previousShiftType || 'Custom Shift',
        startTime: nextChange.previousShiftStartTime,
        endTime: nextChange.previousShiftEndTime,
        breakDuration: nextChange.previousBreakDuration ?? 60,
        gracePeriod: nextChange.previousGracePeriod ?? 15,
        weeklyOff: nextChange.previousWeeklyOff || ['Sunday'],
        effectiveFrom: nextChange.previousEffectiveFrom || '',
        effectiveUntil: '',
        status: nextChange.previousStatus || 'Active',
      });
    }
  }

  // Fallback to company active shift only when employee lacks an individual shift assignment
  return assigned || getActiveShiftForCompany(globalShifts, employee?.companyId || '', activeShiftId);
}

/**
 * Validates employee-level shift configuration including optional Effective Until date.
 */
export function validateEmployeeShiftInput(data) {
  const base = validateShiftInput(data);
  const errors = { ...base.errors };

  if (!data.effectiveFrom) {
    errors.effectiveFrom = 'Effective From date is required.';
  }
  if (data.effectiveFrom && data.effectiveUntil && data.effectiveUntil < data.effectiveFrom) {
    errors.effectiveUntil = 'Effective Until date cannot be before Effective From date.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

