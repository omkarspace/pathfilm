import { CITIES, MONTH_LONG, MONTH_SHORT } from '@/lib/constants';
import type {
  CameraState,
  City,
  DistanceUnit,
  RawPoint,
  WorldPoint,
} from '@/types/studio';

export function haversineKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function latLngToWorld(lat: number, lng: number): WorldPoint {
  const cl = Math.max(-85.0511, Math.min(85.0511, lat));
  const s = Math.sin((cl * Math.PI) / 180);
  return {
    x: (lng + 180) / 360,
    y: 0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI),
  };
}

export function worldToScreen(
  wx: number,
  wy: number,
  cam: CameraState,
  canvasWidth: number,
  canvasHeight: number
): { x: number; y: number } {
  const sc = Math.pow(2, cam.zoom) * 256;
  return {
    x: canvasWidth / 2 + (wx - cam.wx) * sc,
    y: canvasHeight / 2 + (wy - cam.wy) * sc,
  };
}

export function useMiles(unit: DistanceUnit): boolean {
  if (unit === 'mi') return true;
  if (unit === 'km') return false;
  if (typeof navigator === 'undefined') return false;
  return (navigator.language || '').toLowerCase().includes('en-us');
}

export function fmtDist(km: number, unit: DistanceUnit): string {
  if (useMiles(unit)) {
    return `${Math.round(km * 0.621371).toLocaleString('en-US')} mi`;
  }
  return `${Math.round(km).toLocaleString('en-US')} km`;
}

export function fmtTimecode(s: number): string {
  const safe = Math.max(0, s);
  const mins = Math.floor(safe / 60);
  const secs = (safe % 60).toFixed(1).padStart(4, '0');
  return `${String(mins).padStart(2, '0')}:${secs}`;
}

// Fast spatial grid index for nearest-city lookup (2-degree cells)
const CITY_GRID_CELL = 2;
const cityGrid = new Map<string, City[]>();
for (const c of CITIES) {
  const gx = Math.floor(c.lng / CITY_GRID_CELL);
  const gy = Math.floor(c.lat / CITY_GRID_CELL);
  const key = `${gx},${gy}`;
  let bucket = cityGrid.get(key);
  if (!bucket) {
    bucket = [];
    cityGrid.set(key, bucket);
  }
  bucket.push(c);
}

export function findNearestCity(
  lat: number,
  lng: number,
  maxKm = 55
): City | null {
  const radiusDeg = Math.max(1, Math.ceil(maxKm / 100));
  const gx0 = Math.floor(lng / CITY_GRID_CELL);
  const gy0 = Math.floor(lat / CITY_GRID_CELL);
  const span = Math.max(1, Math.ceil(radiusDeg / CITY_GRID_CELL));

  let best: City | null = null;
  let bestD = maxKm;

  for (let gx = gx0 - span; gx <= gx0 + span; gx++) {
    for (let gy = gy0 - span; gy <= gy0 + span; gy++) {
      const bucket = cityGrid.get(`${gx},${gy}`);
      if (!bucket) continue;
      for (const c of bucket) {
        const d = haversineKm(lat, lng, c.lat, c.lng);
        if (d < bestD) {
          bestD = d;
          best = c;
        }
      }
    }
  }
  return best;
}

export function simplifyDP(pts: RawPoint[], eps = 0.008): RawPoint[] {
  if (pts.length <= 2) return pts;
  let maxD = 0;
  let idx = 0;
  const a = pts[0];
  const b = pts[pts.length - 1];
  for (let i = 1; i < pts.length - 1; i++) {
    const dx = b.lng - a.lng;
    const dy = b.lat - a.lat;
    const t =
      !dx && !dy
        ? 0
        : Math.max(
            0,
            Math.min(
              1,
              ((pts[i].lng - a.lng) * dx + (pts[i].lat - a.lat) * dy) /
                (dx * dx + dy * dy)
            )
          );
    const d = Math.hypot(
      pts[i].lng - (a.lng + t * dx),
      pts[i].lat - (a.lat + t * dy)
    );
    if (d > maxD) {
      maxD = d;
      idx = i;
    }
  }
  if (maxD > eps) {
    return simplifyDP(pts.slice(0, idx + 1), eps)
      .slice(0, -1)
      .concat(simplifyDP(pts.slice(idx), eps));
  }
  return [a, b];
}

export function pointToSegmentDist(
  px: number,
  py: number,
  x1: number,
  y1: number,
  x2: number,
  y2: number
): number {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return Math.hypot(px - x1, py - y1);
  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / lenSq));
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}

export function screenBearing(
  x1: number,
  y1: number,
  x2: number,
  y2: number
): number {
  return Math.atan2(y2 - y1, x2 - x1);
}

// Spherical Great-Circle interpolation (slerp) for accurate global flight arcs
export function interpolateGreatCircle(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number,
  steps = 28
): { lat: number; lng: number }[] {
  const toRad = Math.PI / 180;
  const toDeg = 180 / Math.PI;
  const phi1 = lat1 * toRad;
  const lam1 = lng1 * toRad;
  const phi2 = lat2 * toRad;
  const lam2 = lng2 * toRad;

  const x1 = Math.cos(phi1) * Math.cos(lam1);
  const y1 = Math.cos(phi1) * Math.sin(lam1);
  const z1 = Math.sin(phi1);
  const x2 = Math.cos(phi2) * Math.cos(lam2);
  const y2 = Math.cos(phi2) * Math.sin(lam2);
  const z2 = Math.sin(phi2);

  const dot = Math.max(-1, Math.min(1, x1 * x2 + y1 * y2 + z1 * z2));
  const omega = Math.acos(dot);
  const sinO = Math.sin(omega);

  const out: { lat: number; lng: number }[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    if (sinO < 1e-5) {
      out.push({ lat: lat1 + (lat2 - lat1) * t, lng: lng1 + (lng2 - lng1) * t });
      continue;
    }
    const a = Math.sin((1 - t) * omega) / sinO;
    const b = Math.sin(t * omega) / sinO;
    const x = a * x1 + b * x2;
    const y = a * y1 + b * y2;
    const z = a * z1 + b * z2;
    out.push({
      lat: Math.atan2(z, Math.hypot(x, y)) * toDeg,
      lng: Math.atan2(y, x) * toDeg,
    });
  }
  return out;
}

// Consistent timezone-aware date formatting helpers
export function resolveTimeZone(tz: string): string {
  if (!tz || tz === 'auto') return 'UTC';
  return tz;
}

const dtfCache = new Map<string, Intl.DateTimeFormat>();
function getDtf(tz: string): Intl.DateTimeFormat {
  const key = resolveTimeZone(tz);
  let fmt = dtfCache.get(key);
  if (!fmt) {
    try {
      fmt = new Intl.DateTimeFormat('en-US', {
        timeZone: key,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        hour12: false,
      });
    } catch {
      fmt = new Intl.DateTimeFormat('en-US', {
        timeZone: 'UTC',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        hour12: false,
      });
    }
    dtfCache.set(key, fmt);
  }
  return fmt;
}

export function getDatePartsInTz(
  ts: number,
  tz: string
): { year: number; month: number; day: number; hour: number } {
  const parts = getDtf(tz).formatToParts(new Date(ts));
  let year = 2026;
  let month = 1;
  let day = 1;
  let hour = 0;
  for (const p of parts) {
    if (p.type === 'year') year = parseInt(p.value, 10);
    else if (p.type === 'month') month = parseInt(p.value, 10);
    else if (p.type === 'day') day = parseInt(p.value, 10);
    else if (p.type === 'hour') hour = parseInt(p.value, 10) % 24;
  }
  return { year, month, day, hour };
}

export function getDayKeyInTz(ts: number, tz: string): string {
  const p = getDatePartsInTz(ts, tz);
  return `${p.year}-${String(p.month).padStart(2, '0')}-${String(p.day).padStart(2, '0')}`;
}

export function getMonthKeyInTz(ts: number, tz: string): string {
  const p = getDatePartsInTz(ts, tz);
  return `${p.year}-${String(p.month).padStart(2, '0')}`;
}

export function fmtShortDateInTz(ts: number, tz: string): string {
  const p = getDatePartsInTz(ts, tz);
  return `${MONTH_SHORT[p.month - 1]} ${p.day}`;
}

export function fmtMonthYearInTz(ts: number, tz: string): string {
  const p = getDatePartsInTz(ts, tz);
  return `${MONTH_LONG[p.month - 1]} ${p.year}`;
}

export function fmtRangeInTz(startTs: number, endTs: number, tz: string): string {
  const d1 = getDatePartsInTz(startTs, tz);
  const d2 = getDatePartsInTz(endTs, tz);
  return `${MONTH_SHORT[d1.month - 1]} ${d1.day} – ${MONTH_SHORT[d2.month - 1]} ${d2.day}, ${d2.year}`;
}
