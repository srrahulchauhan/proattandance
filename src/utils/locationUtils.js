/**
 * One-time GPS location capture & reverse-geocoding utilities.
 *
 * Privacy guarantee: This module strictly calls `navigator.geolocation.getCurrentPosition`
 * only when explicitly triggered by a user marking attendance / checking in / checking out.
 * It NEVER uses `watchPosition` or tracks location continuously in the background.
 */

export function parseCoordinate(value) {
  if (value === null || value === undefined || value === '') return null;
  const num = Number(value);
  return Number.isFinite(num) ? num : null;
}

export function hasValidCoordinates(obj) {
  if (!obj || typeof obj !== 'object') return false;
  const lat = parseCoordinate(obj.latitude);
  const lng = parseCoordinate(obj.longitude);
  return lat !== null && lng !== null && lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180;
}

export function formatCoords(latitude, longitude, digits = 6) {
  const lat = parseCoordinate(latitude);
  const lng = parseCoordinate(longitude);
  if (lat === null || lng === null) return '';
  return `${lat.toFixed(digits)}, ${lng.toFixed(digits)}`;
}

export function buildGoogleMapsUrl(latitude, longitude) {
  const lat = parseCoordinate(latitude);
  const lng = parseCoordinate(longitude);
  if (lat === null || lng === null) return '';
  return `https://www.google.com/maps?q=${lat.toFixed(6)},${lng.toFixed(6)}`;
}

export function formatTime12h(date = new Date()) {
  const d = date instanceof Date ? date : new Date(date);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  }).toUpperCase();
}

export function formatIsoTimeLabel(isoString) {
  if (!isoString) return '';
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

export function isSecureContextForGeo() {
  if (typeof window === 'undefined') return false;
  if (window.isSecureContext) return true;
  const host = window.location?.hostname || '';
  return host === 'localhost' || host === '127.0.0.1' || host === '[::1]';
}

function buildCompactAddress(addr) {
  if (!addr || typeof addr !== 'object') return '';
  const parts = [
    addr.house_number && addr.road
      ? `${addr.house_number} ${addr.road}`
      : addr.road || addr.neighbourhood || addr.suburb,
    addr.city || addr.town || addr.village || addr.county,
    addr.state_district || addr.state,
    addr.postcode,
    addr.country,
  ].filter(Boolean);
  return parts.join(', ');
}

export async function reverseGeocode(latitude, longitude, timeoutMs = 6000) {
  const lat = parseCoordinate(latitude);
  const lng = parseCoordinate(longitude);
  if (lat === null || lng === null) return '';

  const fallback = `GPS ${lat.toFixed(6)}, ${lng.toFixed(6)}`;
  if (typeof fetch !== 'function') return fallback;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(
      lat
    )}&lon=${encodeURIComponent(lng)}&zoom=18&addressdetails=1`;
    const res = await fetch(url, {
      method: 'GET',
      signal: controller.signal,
      headers: {
        Accept: 'application/json',
      },
    });
    if (!res.ok) return fallback;
    const data = await res.json();
    const display = (data?.display_name || '').trim();
    const compact = buildCompactAddress(data?.address);
    return display || compact || fallback;
  } catch {
    return fallback;
  } finally {
    clearTimeout(timer);
  }
}

export function captureOneTimeLocation({
  timeout = 12000,
  enableHighAccuracy = true,
  reverseLookup = true,
} = {}) {
  return new Promise((resolve) => {
    const now = new Date();
    const baseFail = (status, error) => ({
      ok: false,
      status,
      latitude: null,
      longitude: null,
      accuracy: null,
      address: '',
      mapsUrl: '',
      capturedAt: null,
      time: formatTime12h(now),
      error,
    });

    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      resolve(
        baseFail(
          'unsupported',
          'GPS geolocation is not supported on this device or browser.'
        )
      );
      return;
    }

    if (!isSecureContextForGeo()) {
      resolve(
        baseFail(
          'insecure',
          'GPS capture requires HTTPS (or localhost). Attendance will still be saved without coordinates.'
        )
      );
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const capturedDate = new Date();
        const rawLat = position.coords?.latitude;
        const rawLng = position.coords?.longitude;
        const lat = parseCoordinate(rawLat);
        const lng = parseCoordinate(rawLng);
        const accuracy = Number.isFinite(position.coords?.accuracy)
          ? Math.round(position.coords.accuracy)
          : null;

        if (lat === null || lng === null) {
          resolve(
            baseFail('unavailable', 'Received invalid GPS coordinates from device.')
          );
          return;
        }

        const fixedLat = Number(lat.toFixed(6));
        const fixedLng = Number(lng.toFixed(6));
        const address = reverseLookup
          ? await reverseGeocode(fixedLat, fixedLng)
          : `GPS ${fixedLat.toFixed(6)}, ${fixedLng.toFixed(6)}`;

        resolve({
          ok: true,
          status: 'captured',
          latitude: fixedLat,
          longitude: fixedLng,
          accuracy,
          address,
          mapsUrl: buildGoogleMapsUrl(fixedLat, fixedLng),
          capturedAt: capturedDate.toISOString(),
          time: formatTime12h(capturedDate),
          error: '',
        });
      },
      (geoError) => {
        const code = geoError?.code;
        if (code === 1) {
          resolve(
            baseFail(
              'denied',
              'Location permission denied. Enable location access to attach GPS coordinates.'
            )
          );
        } else if (code === 2) {
          resolve(
            baseFail(
              'unavailable',
              'Unable to determine your GPS location. Check device location services.'
            )
          );
        } else if (code === 3) {
          resolve(
            baseFail(
              'timeout',
              'GPS location request timed out. Try again in an open area.'
            )
          );
        } else {
          resolve(
            baseFail(
              'error',
              geoError?.message || 'Could not capture GPS location.'
            )
          );
        }
      },
      {
        enableHighAccuracy,
        timeout,
        maximumAge: 0,
      }
    );
  });
}

export function extractLocationSnapshot(loc) {
  if (!hasValidCoordinates(loc)) return null;
  const lat = Number(parseCoordinate(loc.latitude).toFixed(6));
  const lng = Number(parseCoordinate(loc.longitude).toFixed(6));
  return {
    latitude: lat,
    longitude: lng,
    accuracy: Number.isFinite(Number(loc.accuracy)) ? Math.round(Number(loc.accuracy)) : null,
    address: loc.address || `GPS ${lat.toFixed(6)}, ${lng.toFixed(6)}`,
    mapsUrl: loc.mapsUrl || buildGoogleMapsUrl(lat, lng),
    time: loc.time || '',
    capturedAt: loc.capturedAt || loc.timestamp || null,
  };
}

export function getRecordLocationInfo(record) {
  if (!record) return null;
  if (hasValidCoordinates(record)) {
    return extractLocationSnapshot({
      latitude: record.latitude,
      longitude: record.longitude,
      accuracy: record.accuracy,
      address: record.address,
      mapsUrl: record.mapsUrl,
      time: record.markedTime || record.checkIn || record.checkOut || '',
      capturedAt: record.locationCapturedAt || record.markedAt || record.updatedAt || null,
    });
  }
  if (hasValidCoordinates(record.checkOutLocation)) {
    return extractLocationSnapshot(record.checkOutLocation);
  }
  if (hasValidCoordinates(record.checkInLocation)) {
    return extractLocationSnapshot(record.checkInLocation);
  }
  return null;
}
