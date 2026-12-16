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

export function formatDisplayDate(isoDate) {
  if (!isoDate) return '—';
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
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
