import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Check,
  Clock,
  ExternalLink,
  Loader2,
  MapPin,
  Moon,
  Navigation,
  ShieldCheck,
  Timer,
  Trash2,
  X,
} from 'lucide-react';
import {
  buildGoogleMapsUrl,
  captureOneTimeLocation,
  extractLocationSnapshot,
  formatCoords,
  formatTime12h,
  getRecordLocationInfo,
  hasValidCoordinates,
} from '../utils/locationUtils';
import { ATTENDANCE_STATUSES, STATUS_META } from '../utils/salaryCalculations';
import {
  PUNCTUALITY_META,
  createShiftSnapshot,
  evaluateAttendanceAgainstShift,
  formatDurationHM,
  formatShiftTimingLabel,
  getEffectiveShiftForEmployee,
} from '../utils/shiftUtils';

export function AttendanceFormModal({
  isOpen,
  company,
  employees,
  existingRecords,
  shifts = [],
  activeShiftId = '',
  activeShift = null,
  initialEmployeeId,
  initialDate,
  captureGpsOnMark = true,
  onClose,
  onSave,
  onDelete,
}) {
  const [employeeId, setEmployeeId] = useState(initialEmployeeId || '');
  const [date, setDate] = useState(initialDate || '');
  const [status, setStatus] = useState('Present');
  const [checkIn, setCheckIn] = useState('');
  const [checkOut, setCheckOut] = useState('');
  const [notes, setNotes] = useState('');
  const [selectedShiftId, setSelectedShiftId] = useState('');
  const [lockedSnapshot, setLockedSnapshot] = useState(null);

  // One-time GPS location state
  const [locationData, setLocationData] = useState(null);
  const [checkInLocation, setCheckInLocation] = useState(null);
  const [checkOutLocation, setCheckOutLocation] = useState(null);
  const [autoCapture, setAutoCapture] = useState(captureGpsOnMark);
  const [gpsBusy, setGpsBusy] = useState(false);
  const [gpsError, setGpsError] = useState('');
  const [saving, setSaving] = useState(false);

  const activeEmployees = employees.filter(
    (e) => e.companyId === company?.companyId && e.status === 'Active'
  );

  const getEmployeeShiftForDate = (empId, dt) => {
    const emp = employees.find((e) => e.id === empId);
    if (!emp) return activeShift || shifts[0] || null;
    return getEffectiveShiftForEmployee(emp, dt, shifts, activeShiftId || activeShift?.shiftId || '');
  };

  const loadRecordIntoForm = (empId, dt) => {
    const empShift = getEmployeeShiftForDate(empId, dt);
    const match = existingRecords.find(
      (r) =>
        r.companyId === company?.companyId &&
        r.employeeId === empId &&
        r.date === dt
    );
    if (match) {
      setStatus(match.status);
      setCheckIn(match.checkIn || '');
      setCheckOut(match.checkOut || '');
      setNotes(match.notes || '');
      setLockedSnapshot(match.shiftSnapshot || null);
      setSelectedShiftId(match.shiftSnapshot?.shiftId || empShift?.shiftId || activeShift?.shiftId || '');
      const existingLoc = getRecordLocationInfo(match);
      setLocationData(existingLoc);
      setCheckInLocation(
        hasValidCoordinates(match.checkInLocation)
          ? extractLocationSnapshot(match.checkInLocation)
          : null
      );
      setCheckOutLocation(
        hasValidCoordinates(match.checkOutLocation)
          ? extractLocationSnapshot(match.checkOutLocation)
          : null
      );
    } else {
      setStatus('Present');
      setCheckIn(formatTime12h(new Date()));
      setCheckOut('');
      setNotes('');
      setLockedSnapshot(null);
      setSelectedShiftId(empShift?.shiftId || activeShift?.shiftId || shifts[0]?.shiftId || '');
      setLocationData(null);
      setCheckInLocation(null);
      setCheckOutLocation(null);
    }
    setGpsError('');
  };

  useEffect(() => {
    if (!isOpen) return;
    const empId = initialEmployeeId || activeEmployees[0]?.id || '';
    const dt = initialDate || '';
    setEmployeeId(empId);
    setDate(dt);
    setAutoCapture(captureGpsOnMark);
    setSaving(false);
    setGpsBusy(false);
    loadRecordIntoForm(empId, dt);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, initialEmployeeId, initialDate, company?.companyId, captureGpsOnMark, activeShift?.shiftId, activeShiftId]);

  const currentEmpEffectiveShift = useMemo(
    () => getEmployeeShiftForDate(employeeId, date),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [employeeId, date, employees, shifts, activeShiftId, activeShift?.shiftId]
  );

  const availableShifts = useMemo(() => {
    const base = (shifts || []).filter(
      (s) => s.status === 'Active' || s.shiftId === activeShift?.shiftId
    );
    if (
      currentEmpEffectiveShift &&
      !base.some((s) => s.shiftId === currentEmpEffectiveShift.shiftId)
    ) {
      return [
        { ...currentEmpEffectiveShift, _isEmployeeShift: true },
        ...base,
      ];
    }
    return base.map((s) =>
      currentEmpEffectiveShift && s.shiftId === currentEmpEffectiveShift.shiftId
        ? { ...s, _isEmployeeShift: true }
        : s
    );
  }, [shifts, activeShift?.shiftId, currentEmpEffectiveShift]);

  const effectiveShiftForCalc = useMemo(() => {
    if (lockedSnapshot) return lockedSnapshot;
    const chosen = availableShifts.find((s) => s.shiftId === selectedShiftId);
    return chosen || currentEmpEffectiveShift || activeShift || null;
  }, [lockedSnapshot, availableShifts, selectedShiftId, currentEmpEffectiveShift, activeShift]);

  const liveEval = useMemo(
    () =>
      evaluateAttendanceAgainstShift(
        { status, checkIn, checkOut, shiftSnapshot: lockedSnapshot },
        effectiveShiftForCalc
      ),
    [status, checkIn, checkOut, lockedSnapshot, effectiveShiftForCalc]
  );

  if (!isOpen) return null;

  const isCompanyInactive = company?.status === 'Inactive';
  const existingRecord = existingRecords.find(
    (r) =>
      r.companyId === company?.companyId &&
      r.employeeId === employeeId &&
      r.date === date
  );

  const selectedEmp = employees.find((e) => e.id === employeeId);
  const isEmpInactive = selectedEmp?.status === 'Inactive';
  const blocked = isCompanyInactive || (isEmpInactive && !existingRecord);

  const handleEmployeeOrDateChange = (nextEmpId, nextDate) => {
    setEmployeeId(nextEmpId);
    setDate(nextDate);
    loadRecordIntoForm(nextEmpId, nextDate);
  };

  const runSingleGpsCapture = async (stampTarget = null) => {
    if (gpsBusy || blocked) return null;
    setGpsBusy(true);
    setGpsError('');
    try {
      const res = await captureOneTimeLocation();
      if (res.ok) {
        const snapshot = extractLocationSnapshot(res);
        setLocationData(snapshot);
        if (stampTarget === 'checkIn') {
          setCheckIn(res.time);
          setCheckInLocation(snapshot);
        } else if (stampTarget === 'checkOut') {
          setCheckOut(res.time);
          setCheckOutLocation(snapshot);
        }
        return res;
      }
      setGpsError(res.error || 'Could not capture GPS location.');
      if (stampTarget === 'checkIn') setCheckIn(formatTime12h(new Date()));
      if (stampTarget === 'checkOut') setCheckOut(formatTime12h(new Date()));
      return res;
    } finally {
      setGpsBusy(false);
    }
  };

  const handleStampNow = async (field) => {
    const nowTime = formatTime12h(new Date());
    if (field === 'checkIn') setCheckIn(nowTime);
    else setCheckOut(nowTime);
    if (autoCapture) {
      await runSingleGpsCapture(field);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!employeeId || !date || blocked || saving) return;

    setSaving(true);
    let finalLoc = locationData;
    let finalStatus = '';
    let finalError = '';
    let finalCheckInLoc = checkInLocation;
    let finalCheckOutLoc = checkOutLocation;
    const now = new Date();
    const nowIso = now.toISOString();
    const timeNow = formatTime12h(now);

    try {
      // Capture GPS once on save if enabled and not yet captured for this entry
      if (autoCapture && !hasValidCoordinates(finalLoc)) {
        setGpsBusy(true);
        const res = await captureOneTimeLocation();
        setGpsBusy(false);
        if (res.ok) {
          finalLoc = extractLocationSnapshot(res);
          setLocationData(finalLoc);
          finalStatus = 'captured';
          if ((status === 'Present' || status === 'Half Day') && !finalCheckInLoc) {
            finalCheckInLoc = { ...finalLoc, time: checkIn || res.time, capturedAt: res.capturedAt };
          }
          if (checkOut && !finalCheckOutLoc) {
            finalCheckOutLoc = { ...finalLoc, time: checkOut, capturedAt: res.capturedAt };
          }
        } else {
          finalStatus = res.status;
          finalError = res.error;
          setGpsError(res.error);
        }
      } else if (hasValidCoordinates(finalLoc)) {
        finalStatus = 'captured';
      }

      const nextCheckIn =
        status === 'Present' || status === 'Half Day' ? checkIn || timeNow : '';
      const nextCheckOut =
        status === 'Present' || status === 'Half Day' ? checkOut : '';

      const snapToSave =
        lockedSnapshot ||
        (effectiveShiftForCalc ? createShiftSnapshot(effectiveShiftForCalc) : null);

      onSave({
        companyId: company.companyId,
        employeeId,
        date,
        status,
        checkIn: nextCheckIn,
        checkOut: nextCheckOut,
        shiftSnapshot: snapToSave,
        punctualityStatus: liveEval.punctualityStatus,
        earlyByMinutes: liveEval.earlyByMinutes,
        lateByMinutes: liveEval.lateByMinutes,
        workingMinutes: liveEval.workingMinutes,
        workingHours: liveEval.workingHours,
        overtimeMinutes: liveEval.overtimeMinutes,
        shortMinutes: liveEval.shortMinutes,
        markedTime: finalLoc?.time || nextCheckIn || nextCheckOut || timeNow,
        markedAt: finalLoc?.capturedAt || nowIso,
        latitude: finalLoc?.latitude ?? null,
        longitude: finalLoc?.longitude ?? null,
        accuracy: finalLoc?.accuracy ?? null,
        address: finalLoc?.address || '',
        mapsUrl:
          finalLoc?.mapsUrl ||
          (hasValidCoordinates(finalLoc)
            ? buildGoogleMapsUrl(finalLoc.latitude, finalLoc.longitude)
            : ''),
        locationCapturedAt: finalLoc?.capturedAt || null,
        locationStatus: finalStatus || (autoCapture ? '' : 'skipped'),
        locationError: finalError,
        checkInLocation: finalCheckInLoc || null,
        checkOutLocation: finalCheckOutLoc || null,
        notes,
      });
    } finally {
      setSaving(false);
      setGpsBusy(false);
    }
  };

  const mapsUrl = hasValidCoordinates(locationData)
    ? locationData.mapsUrl || buildGoogleMapsUrl(locationData.latitude, locationData.longitude)
    : '';

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/60 backdrop-blur-xs p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="animate-sheet-up w-full max-w-lg max-h-[92dvh] overflow-y-auto overscroll-contain rounded-t-3xl sm:rounded-2xl bg-white p-5 pb-[max(20px,env(safe-area-inset-bottom))] sm:p-6 shadow-2xl dark:bg-slate-900 dark:border dark:border-slate-800"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-slate-300 dark:bg-slate-700 sm:hidden" />

        <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
          <div>
            <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
              {existingRecord ? 'Edit Attendance' : 'Mark Attendance'}
            </h2>
            <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              Saves date, time, status &amp; one-time GPS location
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {blocked && (
            <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-xs font-bold text-red-700">
              <AlertCircle size={15} className="mt-0.5 shrink-0" />
              <span>
                {isCompanyInactive
                  ? 'Inactive company: new attendance marking is disabled.'
                  : 'Inactive employee: reactivate employee before marking attendance.'}
              </span>
            </div>
          )}

          {existingRecord && !blocked && (
            <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-800 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-300">
              <AlertCircle size={15} className="mt-0.5 shrink-0 text-amber-600" />
              <span>
                Already marked ({existingRecord.status}) — saving updates this entry while keeping all other records.
              </span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
                Employee
              </label>
              <select
                value={employeeId}
                onChange={(e) => handleEmployeeOrDateChange(e.target.value, date)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              >
                {activeEmployees.map((emp) => (
                  <option key={emp.id} value={emp.id}>
                    {emp.name} ({emp.id})
                  </option>
                ))}
                {selectedEmp && selectedEmp.status === 'Inactive' && (
                  <option value={selectedEmp.id}>
                    {selectedEmp.name} ({selectedEmp.id} • Inactive)
                  </option>
                )}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
                Date
              </label>
              <input
                type="date"
                value={date}
                onChange={(e) => handleEmployeeOrDateChange(employeeId, e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
          </div>

          <div>
            <label className="mb-2 block text-xs font-bold text-slate-700 dark:text-slate-300">
              Status
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {ATTENDANCE_STATUSES.map((st) => {
                const active = status === st;
                const meta = STATUS_META[st] || STATUS_META.Present;
                return (
                  <button
                    key={st}
                    type="button"
                    disabled={blocked}
                    onClick={() => setStatus(st)}
                    className={`flex items-center justify-between rounded-xl border px-3 py-2.5 text-left text-xs font-bold transition ${
                      active
                        ? 'border-blue-600 bg-blue-50 text-blue-700 ring-2 ring-blue-600/15 dark:bg-blue-950/60 dark:text-blue-300'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: meta.dot }}
                      />
                      {st}
                    </span>
                    {active && <Check size={14} className="text-blue-600" />}
                  </button>
                );
              })}
            </div>
          </div>

          {(status === 'Present' || status === 'Half Day') && (
            <div className="space-y-3">
              {/* Assigned Shift Info / Selector */}
              <div className="rounded-2xl border border-indigo-200/80 bg-indigo-50/50 p-3 space-y-2 dark:border-indigo-900/60 dark:bg-indigo-950/25">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 text-xs font-extrabold text-indigo-800 dark:text-indigo-200">
                    {liveEval.isOvernight ? <Moon size={13} /> : <Timer size={13} />}
                    <span>
                      {lockedSnapshot ? 'Saved Shift Snapshot' : 'Shift for this Attendance'}
                    </span>
                  </span>
                  {effectiveShiftForCalc && (
                    <span className="rounded-full bg-white/90 px-2.5 py-0.5 text-[10.5px] font-bold text-indigo-700 dark:bg-slate-900 dark:text-indigo-300">
                      {formatShiftTimingLabel(effectiveShiftForCalc)}
                    </span>
                  )}
                </div>

                {!lockedSnapshot && availableShifts.length > 0 ? (
                  <>
                    <select
                      value={selectedShiftId}
                      onChange={(e) => setSelectedShiftId(e.target.value)}
                      disabled={blocked}
                      className="w-full rounded-xl border border-indigo-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-800 dark:border-indigo-800 dark:bg-slate-900 dark:text-white"
                    >
                      {availableShifts.map((s) => (
                        <option key={s.shiftId} value={s.shiftId}>
                          {s.name} ({formatShiftTimingLabel(s)})
                          {s._isEmployeeShift ? ' • Assigned' : ''}
                          {s.status === 'Inactive' ? ' • Inactive' : ''}
                        </option>
                      ))}
                    </select>
                    {currentEmpEffectiveShift?.status === 'Inactive' &&
                      selectedShiftId === currentEmpEffectiveShift.shiftId && (
                        <div className="flex items-center gap-1 text-[10.5px] font-semibold text-amber-700 dark:text-amber-300">
                          <AlertCircle size={12} />
                          <span>This employee&apos;s assigned shift is currently Inactive.</span>
                        </div>
                      )}
                  </>
                ) : (
                  <div className="text-[11px] font-semibold text-indigo-700/90 dark:text-indigo-300">
                    {liveEval.shiftName} • Break: {liveEval.breakDuration}m • Grace: {liveEval.gracePeriod}m (locked to preserve history)
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <div className="mb-1 flex items-center justify-between">
                    <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                      Check In
                    </label>
                    <button
                      type="button"
                      disabled={blocked || gpsBusy}
                      onClick={() => handleStampNow('checkIn')}
                      className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-1.5 py-0.5 text-[10px] font-extrabold text-emerald-700 hover:bg-emerald-100 disabled:opacity-50 dark:bg-emerald-950/60 dark:text-emerald-300"
                    >
                      <Clock size={10} />
                      Now
                    </button>
                  </div>
                  <input
                    type="text"
                    value={checkIn}
                    onChange={(e) => setCheckIn(e.target.value)}
                    placeholder="e.g. 09:15 AM"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-medium dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>
                <div>
                  <div className="mb-1 flex items-center justify-between">
                    <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                      Check Out
                    </label>
                    <button
                      type="button"
                      disabled={blocked || gpsBusy}
                      onClick={() => handleStampNow('checkOut')}
                      className="inline-flex items-center gap-1 rounded-md bg-blue-50 px-1.5 py-0.5 text-[10px] font-extrabold text-blue-700 hover:bg-blue-100 disabled:opacity-50 dark:bg-blue-950/60 dark:text-blue-300"
                    >
                      <Clock size={10} />
                      Now
                    </button>
                  </div>
                  <input
                    type="text"
                    value={checkOut}
                    onChange={(e) => setCheckOut(e.target.value)}
                    placeholder="e.g. 06:00 PM"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-medium dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>
              </div>

              {/* Live Shift Auto-Calculation Summary */}
              {(liveEval.punctualityStatus || liveEval.workingMinutes > 0) && (
                <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-slate-200/80 bg-slate-50/80 p-3 text-[11px] font-bold dark:border-slate-700 dark:bg-slate-800/70">
                  {liveEval.punctualityStatus && (
                    <span
                      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 ${
                        (PUNCTUALITY_META[liveEval.punctualityStatus] || PUNCTUALITY_META['On Time']).badge
                      }`}
                    >
                      {liveEval.punctualityStatus}
                      {liveEval.isLate && liveEval.lateByMinutes > 0
                        ? ` (+${formatDurationHM(liveEval.lateByMinutes)})`
                        : liveEval.isEarly && liveEval.earlyByMinutes > 0
                        ? ` (-${formatDurationHM(liveEval.earlyByMinutes)})`
                        : ''}
                    </span>
                  )}
                  {liveEval.workingMinutes > 0 && (
                    <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300">
                      Worked: {formatDurationHM(liveEval.workingMinutes)}
                    </span>
                  )}
                  {liveEval.overtimeMinutes > 0 && (
                    <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                      OT: +{formatDurationHM(liveEval.overtimeMinutes)}
                    </span>
                  )}
                  {liveEval.shortMinutes > 0 && (
                    <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300">
                      Short: -{formatDurationHM(liveEval.shortMinutes)}
                    </span>
                  )}
                </div>
              )}
            </div>
          )}

          {/* One-Time GPS Location Capture Card */}
          <div className="rounded-2xl border border-blue-200/80 bg-blue-50/50 p-3.5 space-y-2.5 dark:border-blue-900/60 dark:bg-blue-950/25">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-blue-600 text-white">
                  <MapPin size={14} />
                </div>
                <div>
                  <div className="flex items-center gap-1.5 text-xs font-extrabold text-slate-900 dark:text-white">
                    <span>GPS Location</span>
                    <span
                      className={`live-dot ${
                        gpsBusy
                          ? 'text-amber-500'
                          : hasValidCoordinates(locationData)
                          ? 'text-emerald-500'
                          : 'text-blue-500'
                      }`}
                      style={{ width: '0.45rem', height: '0.45rem' }}
                    />
                  </div>
                  <div className="flex items-center gap-1 text-[10.5px] font-semibold text-slate-500 dark:text-slate-400">
                    <ShieldCheck size={11} className="text-emerald-600" />
                    Captured once on mark • No continuous tracking
                  </div>
                </div>
              </div>

              <button
                type="button"
                disabled={blocked || gpsBusy}
                onClick={() => runSingleGpsCapture(null)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-3 py-1.5 text-[11px] font-extrabold text-white shadow-xs hover:bg-blue-700 active:scale-95 disabled:opacity-60"
              >
                {gpsBusy ? (
                  <>
                    <Loader2 size={12} className="animate-spin" />
                    Capturing...
                  </>
                ) : (
                  <>
                    <Navigation size={12} />
                    {hasValidCoordinates(locationData) ? 'Refresh GPS' : 'Capture GPS'}
                  </>
                )}
              </button>
            </div>

            {hasValidCoordinates(locationData) ? (
              <div className="rounded-xl border border-emerald-200 bg-white p-2.5 text-xs space-y-1 dark:border-emerald-900/60 dark:bg-slate-900">
                <div className="flex flex-wrap items-center justify-between gap-1.5">
                  <span className="font-mono text-[11px] font-bold text-slate-800 dark:text-slate-200">
                    {formatCoords(locationData.latitude, locationData.longitude)}
                  </span>
                  {locationData.accuracy != null && (
                    <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                      ±{locationData.accuracy} m
                    </span>
                  )}
                </div>
                {locationData.address && (
                  <p className="text-[11px] font-medium leading-snug text-slate-600 dark:text-slate-300">
                    {locationData.address}
                  </p>
                )}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <span className="text-[10.5px] font-semibold text-slate-400">
                    {locationData.time ? `Captured at ${locationData.time}` : 'GPS verified'}
                  </span>
                  {mapsUrl && (
                    <a
                      href={mapsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-lg bg-blue-50 px-2 py-1 text-[10.5px] font-extrabold text-blue-700 hover:bg-blue-100 dark:bg-blue-950/60 dark:text-blue-300"
                    >
                      <ExternalLink size={11} />
                      Open in Google Maps
                    </a>
                  )}
                </div>
              </div>
            ) : (
              <div className="text-[11px] font-medium text-slate-600 dark:text-slate-300">
                {gpsBusy
                  ? 'Requesting your current location (one-time)...'
                  : 'Click "Capture GPS" now, or leave auto-capture checked to record location when you save.'}
              </div>
            )}

            {gpsError && (
              <div className="flex items-start gap-1.5 rounded-xl border border-amber-200 bg-amber-50 px-2.5 py-2 text-[11px] font-semibold text-amber-800 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-300">
                <AlertCircle size={13} className="mt-0.5 shrink-0" />
                <span>{gpsError}</span>
              </div>
            )}

            <label className="flex cursor-pointer items-center gap-2 pt-0.5 text-[11px] font-semibold text-slate-700 dark:text-slate-300">
              <input
                type="checkbox"
                checked={autoCapture}
                onChange={(e) => setAutoCapture(e.target.checked)}
                className="h-3.5 w-3.5 accent-blue-600"
              />
              <span>Automatically request GPS permission when saving</span>
            </label>
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
              Notes
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Optional remarks..."
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-medium dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>

          <div className="flex items-center justify-between gap-2 pt-1">
            {existingRecord ? (
              <button
                type="button"
                onClick={() => onDelete(existingRecord.id)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-bold text-red-700 hover:bg-red-100"
              >
                <Trash2 size={14} />
                Delete
              </button>
            ) : (
              <span />
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-bold text-slate-600 dark:border-slate-700 dark:text-slate-300"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={blocked || saving}
                className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-blue-500 to-indigo-600 px-5 py-2.5 text-sm font-bold text-white shadow-md shadow-blue-600/25 disabled:opacity-50"
              >
                {saving && <Loader2 size={14} className="animate-spin" />}
                {saving
                  ? 'Saving...'
                  : existingRecord
                  ? 'Update'
                  : 'Save Attendance'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
