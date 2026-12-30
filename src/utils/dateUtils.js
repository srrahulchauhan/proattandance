export const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

export const SHORT_MONTH_NAMES = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

export function getTodayISO() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getCurrentMonthKey() {
  return getTodayISO().slice(0, 7);
}

export function getCurrentYear() {
  return getTodayISO().slice(0, 4);
}

export function formatDisplayDate(isoDate) {
  if (!isoDate) return '—';
  const parts = isoDate.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return isoDate;
  const [y, m, d] = parts;
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function formatDDMMYYYY(isoDate) {
  if (!isoDate) return '—';
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  return `${parts[2]}-${parts[1]}-${parts[0]}`;
}

export function formatShortDate(isoDate) {
  if (!isoDate) return '—';
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
  });
}

export function formatMonthLabel(monthKey) {
  if (!monthKey) return '';
  const [y, m] = monthKey.split('-').map(Number);
  const dt = new Date(y, m - 1, 1);
  return dt.toLocaleDateString('en-IN', {
    month: 'long',
    year: 'numeric',
  });
}

export function shiftMonth(monthKey, delta) {
  const [y, m] = monthKey.split('-').map(Number);
  const dt = new Date(y, m - 1 + delta, 1);
  const ny = dt.getFullYear();
  const nm = String(dt.getMonth() + 1).padStart(2, '0');
  return `${ny}-${nm}`;
}

export function getWeekdayName(isoDate) {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString('en-US', { weekday: 'long' });
}

export function formatTime12h(date = new Date()) {
  const d = date instanceof Date ? date : new Date(date);
  if (Number.isNaN(d.getTime())) return '';
  return d
    .toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    })
    .toUpperCase();
}

export function getMonthCalendarGrid(monthKey) {
  const [y, m] = monthKey.split('-').map(Number);
  const firstDayOfMonth = new Date(y, m - 1, 1);
  const startWeekday = firstDayOfMonth.getDay();
  const daysInMonth = new Date(y, m, 0).getDate();
  const prevMonthDays = new Date(y, m - 1, 0).getDate();

  const cells = [];

  for (let i = startWeekday - 1; i >= 0; i -= 1) {
    const day = prevMonthDays - i;
    const prevKey = shiftMonth(monthKey, -1);
    cells.push({
      day,
      date: `${prevKey}-${String(day).padStart(2, '0')}`,
      inCurrentMonth: false,
    });
  }

  for (let d = 1; d <= daysInMonth; d += 1) {
    const date = `${monthKey}-${String(d).padStart(2, '0')}`;
    cells.push({
      day: d,
      date,
      inCurrentMonth: true,
      weekdayName: getWeekdayName(date),
    });
  }

  const totalCells = cells.length <= 35 ? 35 : 42;
  const nextKey = shiftMonth(monthKey, 1);
  let nextDay = 1;
  while (cells.length < totalCells) {
    cells.push({
      day: nextDay,
      date: `${nextKey}-${String(nextDay).padStart(2, '0')}`,
      inCurrentMonth: false,
    });
    nextDay += 1;
  }

  return cells;
}

export function isDateInFilter(isoDate, filter) {
  if (!filter) return true;
  if (!isoDate || typeof isoDate !== 'string') return false;
  const mode = filter.mode || 'monthly';
  if (mode === 'daily') {
    return isoDate === filter.date;
  }
  if (mode === 'monthly') {
    const targetPrefix = `${filter.year}-${filter.month}`;
    return isoDate.startsWith(targetPrefix);
  }
  if (mode === 'yearly') {
    return isoDate.startsWith(`${filter.year}-`);
  }
  if (mode === 'custom') {
    if (filter.startDate && isoDate < filter.startDate) return false;
    if (filter.endDate && isoDate > filter.endDate) return false;
    return true;
  }
  return true;
}

export function getFilterLabel(filter) {
  if (!filter) return '';
  if (filter.mode === 'daily') return formatDisplayDate(filter.date);
  if (filter.mode === 'monthly') return formatMonthLabel(`${filter.year}-${filter.month}`);
  if (filter.mode === 'yearly') return `Year ${filter.year}`;
  if (filter.mode === 'custom') {
    return `${formatShortDate(filter.startDate)} – ${formatShortDate(filter.endDate)}`;
  }
  return '';
}

function parseLocalDate(isoDate) {
  if (!isoDate) return null;
  const [y, m, d] = isoDate.split('-').map(Number);
  if (!y || !m || !d) return null;
  return new Date(y, m - 1, d);
}

export function calculateDurationFromDates(startISO, endISO) {
  const start = parseLocalDate(startISO);
  const end = parseLocalDate(endISO || getTodayISO());
  if (!start || !end || end < start) {
    return { years: 0, months: 0, days: 0, totalDays: 0, formatted: '0 Days' };
  }

  let years = end.getFullYear() - start.getFullYear();
  let months = end.getMonth() - start.getMonth();
  let days = end.getDate() - start.getDate();

  if (days < 0) {
    const prevMonthLastDay = new Date(end.getFullYear(), end.getMonth(), 0).getDate();
    days += prevMonthLastDay;
    months -= 1;
  }
  if (months < 0) {
    months += 12;
    years -= 1;
  }

  const totalDays = Math.max(
    1,
    Math.round((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1
  );

  const parts = [];
  if (years > 0) parts.push(`${years} ${years === 1 ? 'Yr' : 'Yrs'}`);
  if (months > 0) parts.push(`${months} ${months === 1 ? 'Mo' : 'Mos'}`);
  parts.push(`${days} ${days === 1 ? 'Day' : 'Days'}`);

  return {
    years,
    months,
    days,
    totalDays,
    formatted: parts.join(', '),
  };
}

export function calculateTotalMergedExperience(companies) {
  const today = getTodayISO();
  const intervals = (companies || [])
    .filter((c) => c.joiningDate)
    .map((c) => {
      const start = parseLocalDate(c.joiningDate);
      const endISO = c.status === 'Inactive' && c.leavingDate ? c.leavingDate : today;
      const end = parseLocalDate(endISO);
      if (!start || !end || end < start) return null;
      return [start.getTime(), end.getTime()];
    })
    .filter(Boolean)
    .sort((a, b) => a[0] - b[0]);

  if (intervals.length === 0) {
    return { years: 0, months: 0, days: 0, totalDays: 0, formatted: '0 Days' };
  }

  const merged = [intervals[0]];
  for (let i = 1; i < intervals.length; i += 1) {
    const [curStart, curEnd] = intervals[i];
    const last = merged[merged.length - 1];
    if (curStart <= last[1] + 86400000) {
      last[1] = Math.max(last[1], curEnd);
    } else {
      merged.push([curStart, curEnd]);
    }
  }

  let totalDays = 0;
  for (const [s, e] of merged) {
    totalDays += Math.round((e - s) / 86400000) + 1;
  }

  const years = Math.floor(totalDays / 365);
  const remAfterYears = totalDays % 365;
  const months = Math.floor(remAfterYears / 30);
  const days = remAfterYears % 30;

  const parts = [];
  if (years > 0) parts.push(`${years} ${years === 1 ? 'Yr' : 'Yrs'}`);
  if (months > 0) parts.push(`${months} ${months === 1 ? 'Mo' : 'Mos'}`);
  parts.push(`${days} ${days === 1 ? 'Day' : 'Days'}`);

  return {
    years,
    months,
    days,
    totalDays,
    formatted: parts.join(', '),
  };
}
