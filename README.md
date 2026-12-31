# Attendance Pro

Mobile-responsive Attendance & Daily Salary Management web app built with **React.js**, **JavaScript**, **Vite**, and **Tailwind CSS**.

## Key Features

- **One-Click Attendance Marking**: Quickly mark `Present`, `Half Day`, `Absent`, or `Leave` directly from the Dashboard or Attendance Calendar/Roster.
- **Individual Shift Management**: Configure Morning, Evening, Night (overnight), or Custom shifts independently per employee with Effective From/Until dates and permanent shift change history.
- **Green Full Attendance & Month-wise Balance**: Consistent green badges, percentages, and progress bars for Present and 100% Full Attendance across Dashboard, Calendar, Employee Profile, Salary, and Reports (Late category removed while preserving all historical records and percentage math), plus live month-wise Earned, Paid/Advance, and Balance totals when navigating previous or next months.
- **Attendance History**: Dedicated **History** tab with daily, monthly, yearly, and all-time filters, saved shift snapshots, marked times, and search.
- **Daily, Monthly, Yearly & All-Time Filters**: Filter history and dashboard KPIs effortlessly across any period.
- **Excel Export (`.xlsx`)**: Export filtered, complete, or employee-wise shift & attendance reports, plus full 13-sheet payroll & attendance workbooks.
- **Permanent `localStorage` Persistence**: Auto-saves all companies, employees, shifts, attendance records, transactions, and settings across reloads while preserving historical records.
- **Dashboard & Analytics**: Live KPI cards (Total Present Days, Total Absent Days, Attendance %, salary metrics) and interactive charts.
- **Android Mobile-First Responsive UI**: Touch-friendly cards, controls, floating mobile bottom dock, smooth animations, and full Light & Dark mode support.

## Tech Stack

- React 19 & Vite 6
- Tailwind CSS 4
- Lucide React icons
- Recharts
- SheetJS (`xlsx`) & jsPDF
- Framer Motion

## Development

```bash
npm install
npm run dev
```

## Production Build

```bash
npm run build
npm run preview
```
