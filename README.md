# Attendance Pro

Mobile-responsive Attendance & Daily Salary Management web app built with **React.js**, **JavaScript**, **Vite**, and **Tailwind CSS**.

## Key Features

- **One-Click Attendance Marking**: Quickly mark `Present`, `Half Day`, `Absent`, or `Leave` directly from the Dashboard or Attendance Calendar/Roster.
- **Check-In & Check-Out**: Stamp exact check-in and check-out times (plus separate GPS snapshots for each).
- **One-Time GPS Location Capture**: Requests browser permission and captures latitude, longitude, accuracy, and reverse-geocoded address (via OpenStreetMap Nominatim with coordinate fallback) **only when marking attendance** — never tracks continuously in the background.
- **Attendance History & Google Maps Links**: Dedicated **History & GPS** tab with clickable **Open in Google Maps** links, GPS coordinates, address, check-in/out times, and search.
- **Daily, Monthly, Yearly & All-Time Filters**: Filter history and dashboard KPIs effortlessly across any period.
- **Excel Export (`.xlsx`)**: Export either filtered or complete attendance history with clickable Google Maps hyperlinks, plus full 11-sheet payroll & attendance workbooks.
- **Permanent `localStorage` Persistence**: Auto-saves all companies, employees, attendance records (including GPS metadata), transactions, and settings across reloads while preserving existing records when adding or updating entries.
- **Dashboard & Analytics**: Live KPI cards (Total Present Days, Total Absent Days, Attendance %, salary metrics) and interactive charts.
- **Live Blink Animations & Responsive UI**: GPU-accelerated status blink/sonar dots, smooth shimmer & card entrance animations, dark mode, and an iPhone-style floating mobile bottom dock with crisp iOS/Android home-screen app icons.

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

## Privacy Note

Location access is requested only on explicit user actions (marking attendance, checking in, or checking out). No background or continuous geolocation (`watchPosition`) is used. If permission is denied or GPS is unavailable, attendance is still saved gracefully with a warning notification.
