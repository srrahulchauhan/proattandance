# Attendance Pro

Mobile-responsive Attendance & Daily Salary Management web app built with **React.js**, **JavaScript**, **Vite**, and **Tailwind CSS**.

## Key Features

- **One-Click Attendance Marking**: Quickly mark `Present`, `Half Day`, `Absent`, or `Leave` directly from the Dashboard or Attendance Calendar/Roster.
- **Individual Shift Management**: Configure Morning, Evening, Night (overnight), or Custom shifts independently per employee with Effective From/Until dates and permanent shift change history.
- **Check-In & Check-Out**: Stamp exact check-in and check-out times with automatic Early / On Time / Late, working hours, overtime, and short working hours calculations.
- **Attendance History**: Dedicated **History** tab with daily, monthly, yearly, and all-time filters, saved shift snapshots, check-in/out times, and search.
- **Daily, Monthly, Yearly & All-Time Filters**: Filter history and dashboard KPIs effortlessly across any period.
- **Excel Export (`.xlsx`)**: Export filtered, complete, or employee-wise shift & attendance reports, plus full 13-sheet payroll & attendance workbooks.
- **Permanent `localStorage` Persistence**: Auto-saves all companies, employees, shifts, attendance records, transactions, and settings across reloads while preserving historical records.
- **Dashboard & Analytics**: Live KPI cards (Total Present Days, Total Absent Days, Attendance %, salary metrics) and interactive charts.
- **Live Blink Animations & Responsive UI**: GPU-accelerated status blink/sonar dots, smooth shimmer & card entrance animations, dark mode, and an iPhone-style floating mobile bottom dock.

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
