import { MONTH_LONG, MONTH_SHORT, ROUTE_PALETTES } from '@/lib/constants';
import {
  findNearestCity,
  fmtDist,
  fmtMonthYearInTz,
  fmtRangeInTz,
  getDatePartsInTz,
  getDayKeyInTz,
  getMonthKeyInTz,
  haversineKm,
  latLngToWorld,
  simplifyDP,
} from '@/lib/geo';
import type {
  City,
  DatePreset,
  DistanceUnit,
  PrivacyCluster,
  RawPoint,
  RoutePaletteId,
  Story,
  StudioSettings,
  TransportMode,
  Trip,
  TripAnalytics,
  TripEdge,
  WorldBounds,
} from '@/types/studio';

const MAX_POINTS_CAP = 60_000;

export function downsamplePoints(pts: RawPoint[]): RawPoint[] {
  if (pts.length <= MAX_POINTS_CAP) return pts;
  const stride = Math.ceil(pts.length / MAX_POINTS_CAP);
  const out: RawPoint[] = [];
  for (let i = 0; i < pts.length; i += stride) {
    out.push(pts[i]);
  }
  if (out[out.length - 1] !== pts[pts.length - 1]) {
    out.push(pts[pts.length - 1]);
  }
  return out;
}

export function detectPrivacyClusters(
  pts: RawPoint[],
  timezone = 'auto'
): PrivacyCluster[] {
  const bins = new Map<string, { sLat: number; sLng: number; w: number }>();
  const grid = 0.08;
  for (const p of pts) {
    const key = `${Math.round(p.lat / grid)},${Math.round(p.lng / grid)}`;
    const { hour } = getDatePartsInTz(p.ts, timezone);
    const w = (p.isHomeFlag ? 16 : 0) + (hour >= 0 && hour <= 5 ? 5 : 1);
    let b = bins.get(key);
    if (!b) {
      b = { sLat: 0, sLng: 0, w: 0 };
      bins.set(key, b);
    }
    b.sLat += p.lat * w;
    b.sLng += p.lng * w;
    b.w += w;
  }
  return Array.from(bins.values())
    .sort((a, b) => b.w - a.w)
    .slice(0, 2)
    .map((b) => {
      const lat = b.sLat / b.w;
      const lng = b.sLng / b.w;
      const c = findNearestCity(lat, lng, 60);
      return { lat, lng, cityName: c ? c.name : 'Detected' };
    });
}

export function isInPrivacyZone(
  lat: number,
  lng: number,
  clusters: PrivacyCluster[],
  privacyMask: boolean,
  radiusKm: number
): boolean {
  if (!privacyMask) return false;
  return clusters.some((c) => haversineKm(lat, lng, c.lat, c.lng) <= radiusKm);
}

function sumDistanceInRange(
  pts: RawPoint[],
  startTs: number,
  endTs: number,
  outlierFilter: boolean
): number {
  let km = 0;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1];
    const b = pts[i];
    if (b.ts < startTs || a.ts > endTs) continue;
    const d = haversineKm(a.lat, a.lng, b.lat, b.lng);
    const dtH = Math.max(0.05, Math.abs(b.ts - a.ts) / 3600000);
    if (outlierFilter && d / dtH > 1050 && d < 400) continue;
    km += d;
  }
  return km;
}

export function computePresetsAndStories(
  pts: RawPoint[],
  clusters: PrivacyCluster[],
  outlierFilter: boolean,
  unit: DistanceUnit,
  timezone = 'auto'
): { datePresets: DatePreset[]; stories: Story[] } {
  if (!pts.length) return { datePresets: [], stories: [] };

  const minTs = pts[0].ts;
  const maxTs = pts[pts.length - 1].ts;
  const dMin = getDatePartsInTz(minTs, timezone);
  const dMax = getDatePartsInTz(maxTs, timezone);
  const byDay = new Map<string, number>();
  const byMonth = new Map<string, number>();
  const cityHits = new Map<string, number>();

  let totalKm = 0;
  let farthestPt = pts[0];
  let farthestKm = 0;
  const home = clusters[0] || pts[0];

  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1];
    const b = pts[i];
    const d = haversineKm(a.lat, a.lng, b.lat, b.lng);
    const dtH = Math.max(0.05, Math.abs(b.ts - a.ts) / 3600000);
    if (outlierFilter && d / dtH > 1050 && d < 400) continue;
    totalKm += d;

    const dayKey = getDayKeyInTz(b.ts, timezone);
    const moKey = getMonthKeyInTz(b.ts, timezone);
    byDay.set(dayKey, (byDay.get(dayKey) || 0) + d);
    byMonth.set(moKey, (byMonth.get(moKey) || 0) + d);

    const dH = haversineKm(home.lat, home.lng, b.lat, b.lng);
    if (dH > farthestKm) {
      farthestKm = dH;
      farthestPt = b;
    }
    if (dH > 40) {
      const c = findNearestCity(b.lat, b.lng, 45);
      if (c) cityHits.set(c.name, (cityHits.get(c.name) || 0) + 1);
    }
  }

  const topMonthEntry =
    Array.from(byMonth.entries()).sort((a, b) => b[1] - a[1])[0] || [
      getMonthKeyInTz(minTs, timezone),
      totalKm,
    ];
  const [tmY, tmM] = topMonthEntry[0].split('-').map(Number);
  const topMonthStart = Date.UTC(tmY, tmM - 1, 1);
  const topMonthEnd = Date.UTC(tmY, tmM, 0, 23, 59, 59);

  const topDayEntry =
    Array.from(byDay.entries()).sort((a, b) => b[1] - a[1])[0] || [
      getDayKeyInTz(minTs, timezone),
      0,
    ];
  const topDayStart = Date.parse(`${topDayEntry[0]}T00:00:00Z`);
  const topDayEnd = Date.parse(`${topDayEntry[0]}T23:59:59Z`);
  const tdParts = getDatePartsInTz(topDayStart, timezone);

  const hlStart = Math.max(minTs, topDayStart - 12 * 86400000);
  const hlEnd = Math.min(maxTs, topDayEnd + 12 * 86400000);
  const hlD1 = getDatePartsInTz(hlStart, timezone);
  const hlD2 = getDatePartsInTz(hlEnd, timezone);
  const peakWindowKm = sumDistanceInRange(pts, hlStart, hlEnd, outlierFilter);

  const datePresets: DatePreset[] = [
    {
      id: 'full',
      label: 'Full Recap',
      range: `${MONTH_SHORT[dMin.month - 1]} ${dMin.year} – ${MONTH_SHORT[dMax.month - 1]} ${dMax.year}`,
      km: totalKm,
      start: minTs,
      end: maxTs,
    },
    {
      id: 'highlights',
      label: 'Peak Window',
      range: `${MONTH_SHORT[hlD1.month - 1]} ${hlD1.day} – ${MONTH_SHORT[hlD2.month - 1]} ${hlD2.day}`,
      km: peakWindowKm,
      start: hlStart,
      end: hlEnd,
    },
    {
      id: 'topmonth',
      label: 'Top Month',
      range: `${MONTH_LONG[tmM - 1]} ${tmY}`,
      km: topMonthEntry[1],
      start: topMonthStart,
      end: topMonthEnd,
    },
    {
      id: 'oneday',
      label: 'Biggest Day',
      range: `${MONTH_SHORT[tdParts.month - 1]} ${tdParts.day}, ${tdParts.year}`,
      km: topDayEntry[1],
      start: topDayStart,
      end: topDayEnd,
    },
  ];

  const farCity = findNearestCity(farthestPt.lat, farthestPt.lng, 120);
  const sortedCities = Array.from(cityHits.entries()).sort((a, b) => b[1] - a[1]);
  const topDest = sortedCities[0];
  const secondDest = sortedCities[1];

  const stories: Story[] = [
    {
      id: 's_farthest_pt',
      title: 'Furthest from home',
      badge: 'Milestone',
      sub: `${farCity ? farCity.name : 'Remote destination'} · ${fmtDist(farthestKm, unit)} away`,
      start: Math.max(minTs, farthestPt.ts - 5 * 86400000),
      end: Math.min(maxTs, farthestPt.ts + 5 * 86400000),
    },
    {
      id: 's_farthest_day',
      title: 'Biggest travel day',
      badge: 'Record',
      sub: `${MONTH_SHORT[tdParts.month - 1]} ${tdParts.day}, ${tdParts.year} · ${fmtDist(topDayEntry[1], unit)}`,
      start: Math.max(minTs, topDayStart - 86400000),
      end: Math.min(maxTs, topDayEnd + 86400000),
    },
    {
      id: 's_top_month',
      title: 'Peak travel month',
      badge: 'Month',
      sub: `${MONTH_LONG[tmM - 1]} ${tmY} · ${fmtDist(topMonthEntry[1], unit)}`,
      start: topMonthStart,
      end: topMonthEnd,
    },
    {
      id: 's_top_dest',
      title: 'Most-visited escape',
      badge: 'Favorite',
      sub: `${topDest ? topDest[0] : 'Coastal escape'}${secondDest ? ` & ${secondDest[0]}` : ''} · ${cityHits.size} cities away`,
      start: minTs,
      end: maxTs,
    },
  ];

  return { datePresets, stories };
}

export function buildTripsFromPoints(
  rawPoints: RawPoint[],
  clusters: PrivacyCluster[],
  settings: StudioSettings,
  dateRange: { start: number; end: number }
): { trips: Trip[]; filteredPointCount: number; grandKm: number } {
  const filtered = rawPoints.filter(
    (p) => p.ts >= dateRange.start && p.ts <= dateRange.end
  );
  const home = clusters[0] || { lat: 12.9716, lng: 77.5946, cityName: 'Home' };
  const pal = ROUTE_PALETTES[settings.routeColor] || ROUTE_PALETTES.classic;

  const rawGroups: RawPoint[][] = [];
  let cur: RawPoint[] = [];

  for (let i = 0; i < filtered.length; i++) {
    const pt = filtered[i];
    if (cur.length > 0) {
      const prev = cur[cur.length - 1];
      const dtH = (pt.ts - prev.ts) / 3600000;
      const nearHome = haversineKm(home.lat, home.lng, pt.lat, pt.lng) < 22;
      if (dtH > 36) {
        // Long recording gap: end previous trip cleanly without connecting a fake straight line
        if (cur.length > 1) rawGroups.push(cur);
        cur = [pt];
        continue;
      }
      if (
        nearHome &&
        cur.length > 2 &&
        haversineKm(home.lat, home.lng, prev.lat, prev.lng) > 35
      ) {
        // Genuine return home within the active trip window
        cur.push(pt);
        rawGroups.push(cur);
        cur = [];
        continue;
      }
    }
    cur.push(pt);
  }
  if (cur.length > 1) rawGroups.push(cur);

  const trips: Trip[] = [];
  let grandKm = 0;
  const corridorCounts = new Map<string, number>();

  rawGroups.forEach((grp, idx) => {
    const pts = settings.rawLocation ? grp : simplifyDP(grp, 0.0025);
    const edges: TripEdge[] = [];
    let tripKm = 0;
    const modeKm: Record<TransportMode, number> = {
      car: 0,
      train: 0,
      flight: 0,
      bike: 0,
    };

    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1];
      const b = pts[i];
      const d = haversineKm(a.lat, a.lng, b.lat, b.lng);
      if (d < 0.2) continue;

      const dtH = Math.max(0.02, Math.abs(b.ts - a.ts) / 3600000);
      const speedKmh = d / dtH;
      const modeHint = b.mode || a.mode || '';

      // Skip physically impossible teleport glitches (faster than commercial jets)
      if (settings.outlierFilter && d >= 5 && speedKmh > 1100) {
        continue;
      }

      // Only classify as flight when physically supported by speed (never blind distance!)
      const isFlight =
        (/FLY/i.test(modeHint) && d >= 150 && speedKmh >= 260) ||
        (d >= 200 && speedKmh >= 320);

      let edgeMode: TransportMode = 'car';
      if (isFlight) edgeMode = 'flight';
      else if (/TRAIN/i.test(modeHint)) edgeMode = 'train';
      else if (/MOTOR|CYCLING|BIKE/i.test(modeHint)) edgeMode = 'bike';

      modeKm[edgeMode] += d;

      edges.push({
        from: a,
        to: b,
        fromWorld: latLngToWorld(a.lat, a.lng),
        toWorld: latLngToWorld(b.lat, b.lng),
        distKm: d,
        dashed: false,
        curved: isFlight,
        curveSign: 1,
        cumStart: tripKm,
        cumEnd: tripKm + d,
      });
      tripKm += d;
    }

    // Pick dominant travel mode by actual distance covered
    const mode = (
      Object.entries(modeKm) as [TransportMode, number][]
    ).sort((x, y) => y[1] - x[1])[0][0];

    if (!edges.length || tripKm < settings.minTripDistKm) return;
    grandKm += tripKm;

    // Symmetrical opposite-normal curves for round-trip flights
    const flights = edges.filter((e) => e.curved);
    for (let i = 0; i < flights.length; i++) {
      for (let j = i + 1; j < flights.length; j++) {
        const e1 = flights[i];
        const e2 = flights[j];
        if (haversineKm(e1.from.lat, e1.from.lng, e2.to.lat, e2.to.lng) < 180) {
          e2.curveSign = -1;
        }
      }
    }

    const stops: City[] = [];
    const seen = new Set<string>();
    for (const p of grp) {
      const c = findNearestCity(p.lat, p.lng, 55);
      if (c && !seen.has(c.name)) {
        seen.add(c.name);
        stops.push(c);
      }
    }

    const nonHome = stops.filter(
      (s) => haversineKm(home.lat, home.lng, s.lat, s.lng) > 30
    );
    const label = nonHome.length
      ? nonHome
          .slice(0, 3)
          .map((s) => s.name)
          .join(' · ')
      : `Trip ${idx + 1}`;
    const corridorKey = nonHome[0]?.name || label;
    const cSlot = corridorCounts.get(corridorKey) || 0;
    corridorCounts.set(corridorKey, cSlot + 1);

    const exactDate = fmtRangeInTz(
      grp[0].ts,
      grp[grp.length - 1].ts,
      settings.timezone
    );
    const monthDate = fmtMonthYearInTz(grp[0].ts, settings.timezone);

    let minWx = Infinity;
    let maxWx = -Infinity;
    let minWy = Infinity;
    let maxWy = -Infinity;
    for (const e of edges) {
      minWx = Math.min(minWx, e.fromWorld.x, e.toWorld.x);
      maxWx = Math.max(maxWx, e.fromWorld.x, e.toWorld.x);
      minWy = Math.min(minWy, e.fromWorld.y, e.toWorld.y);
      maxWy = Math.max(maxWy, e.fromWorld.y, e.toWorld.y);
    }

    trips.push({
      id: `trip_${idx}`,
      enabled: true,
      color: pal[trips.length % pal.length],
      label,
      exactDate,
      monthDate,
      mode,
      weight: 1.0,
      corridorOffsetIdx:
        cSlot === 0
          ? 0
          : cSlot % 2 === 1
            ? Math.ceil(cSlot / 2)
            : -cSlot / 2,
      startTs: grp[0].ts,
      endTs: grp[grp.length - 1].ts,
      totalKm: tripKm,
      edges,
      stops,
      bounds: { minWx, maxWx, minWy, maxWy },
      tStart: 0,
      tEnd: 0,
    });
  });

  return { trips, filteredPointCount: filtered.length, grandKm };
}

export function createCustomTrip(
  stops: City[],
  mode: TransportMode,
  dateIso: string,
  color: string,
  customLabel?: string,
  timezone = 'auto'
): Trip | null {
  if (stops.length < 2) return null;
  const startTs = Date.parse(`${dateIso}T08:00:00Z`) || Date.now();
  const pts: RawPoint[] = stops.map((c, idx) => ({
    lat: c.lat,
    lng: c.lng,
    ts: startTs + idx * 6 * 3600000,
    mode:
      mode === 'flight'
        ? 'FLYING'
        : mode === 'train'
          ? 'IN_TRAIN'
          : mode === 'bike'
            ? 'MOTORCYCLING'
            : 'IN_PASSENGER_VEHICLE',
  }));

  const edges: TripEdge[] = [];
  let tripKm = 0;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1];
    const b = pts[i];
    const d = haversineKm(a.lat, a.lng, b.lat, b.lng);
    if (d < 0.2) continue;
    const isFlight = mode === 'flight';
    edges.push({
      from: a,
      to: b,
      fromWorld: latLngToWorld(a.lat, a.lng),
      toWorld: latLngToWorld(b.lat, b.lng),
      distKm: d,
      dashed: false,
      curved: isFlight,
      curveSign: i % 2 === 0 ? -1 : 1,
      cumStart: tripKm,
      cumEnd: tripKm + d,
    });
    tripKm += d;
  }
  if (!edges.length) return null;

  let minWx = Infinity;
  let maxWx = -Infinity;
  let minWy = Infinity;
  let maxWy = -Infinity;
  for (const e of edges) {
    minWx = Math.min(minWx, e.fromWorld.x, e.toWorld.x);
    maxWx = Math.max(maxWx, e.fromWorld.x, e.toWorld.x);
    minWy = Math.min(minWy, e.fromWorld.y, e.toWorld.y);
    maxWy = Math.max(maxWy, e.fromWorld.y, e.toWorld.y);
  }

  return {
    id: `custom_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    enabled: true,
    color,
    label:
      customLabel?.trim() ||
      stops
        .slice(0, 3)
        .map((s) => s.name)
        .join(' → '),
    exactDate: fmtRangeInTz(startTs, pts[pts.length - 1].ts, timezone),
    monthDate: fmtMonthYearInTz(startTs, timezone),
    mode,
    weight: 1.0,
    corridorOffsetIdx: 0,
    startTs,
    endTs: pts[pts.length - 1].ts,
    totalKm: tripKm,
    edges,
    stops,
    bounds: { minWx, maxWx, minWy, maxWy },
    tStart: 0,
    tEnd: 0,
    isCustom: true,
  };
}

export function scheduleTrips(
  trips: Trip[],
  durationSetting: string,
  endPoster: boolean
): {
  activeTrips: Trip[];
  globalBounds: WorldBounds | null;
  autoDuration: number;
  routeDuration: number;
  finaleDuration: number;
  posterDuration: number;
  totalDuration: number;
} {
  const enabled = trips.filter((t) => t.enabled);
  const autoDuration = Math.max(
    14,
    Math.min(48, Math.round(enabled.length * 2.4 + 4))
  );
  const routeDuration =
    durationSetting === 'auto'
      ? autoDuration
      : parseInt(durationSetting, 10) || autoDuration;
  const finaleDuration = 2.6;
  const posterDuration = endPoster ? 3.2 : 0;
  const totalDuration = routeDuration + finaleDuration + posterDuration;

  if (!enabled.length) {
    return {
      activeTrips: [],
      globalBounds: null,
      autoDuration,
      routeDuration,
      finaleDuration,
      posterDuration,
      totalDuration,
    };
  }

  const sumW =
    enabled.reduce((s, t) => s + Math.sqrt(t.totalKm) * (t.weight || 1), 0) ||
    1;
  let cur = 0.45;
  const usable = Math.max(4, routeDuration - 0.45);
  let minWx = Infinity;
  let maxWx = -Infinity;
  let minWy = Infinity;
  let maxWy = -Infinity;

  const scheduled = enabled.map((t) => {
    const dur = ((Math.sqrt(t.totalKm) * (t.weight || 1)) / sumW) * usable;
    const tStart = cur;
    const tEnd = cur + dur;
    cur = tEnd;
    minWx = Math.min(minWx, t.bounds.minWx);
    maxWx = Math.max(maxWx, t.bounds.maxWx);
    minWy = Math.min(minWy, t.bounds.minWy);
    maxWy = Math.max(maxWy, t.bounds.maxWy);
    return { ...t, tStart, tEnd };
  });

  return {
    activeTrips: scheduled,
    globalBounds: { minWx, maxWx, minWy, maxWy },
    autoDuration,
    routeDuration,
    finaleDuration,
    posterDuration,
    totalDuration,
  };
}

export function applyPaletteToTrips(
  trips: Trip[],
  paletteId: RoutePaletteId
): Trip[] {
  const pal = ROUTE_PALETTES[paletteId] || ROUTE_PALETTES.classic;
  return trips.map((t, idx) => ({
    ...t,
    color: pal[idx % pal.length],
  }));
}

export function computeTripAnalytics(
  activeTrips: Trip[],
  timezone = 'auto'
): TripAnalytics {
  const byMode: Record<TransportMode, { km: number; count: number }> = {
    flight: { km: 0, count: 0 },
    car: { km: 0, count: 0 },
    train: { km: 0, count: 0 },
    bike: { km: 0, count: 0 },
  };
  const monthMap = new Map<
    string,
    { label: string; fullMonth: string; km: number; start: number; end: number }
  >();
  const cityCounts = new Map<string, { country: string; visits: number }>();
  const countries = new Set<string>();
  const daysSet = new Set<string>();

  let totalKm = 0;
  let longestTrip: Trip | null = null;

  for (const tr of activeTrips) {
    totalKm += tr.totalKm;
    byMode[tr.mode].km += tr.totalKm;
    byMode[tr.mode].count += 1;

    if (!longestTrip || tr.totalKm > longestTrip.totalKm) {
      longestTrip = tr;
    }

    const d1 = getDatePartsInTz(tr.startTs, timezone);
    const key = `${d1.year}-${String(d1.month).padStart(2, '0')}`;
    const label = `${MONTH_SHORT[d1.month - 1]} '${String(d1.year).slice(2)}`;
    const fullMonth = MONTH_SHORT[d1.month - 1];
    const prevM = monthMap.get(key);
    const moStart = Date.UTC(d1.year, d1.month - 1, 1);
    const moEnd = Date.UTC(d1.year, d1.month, 0, 23, 59, 59);
    if (prevM) {
      prevM.km += tr.totalKm;
    } else {
      monthMap.set(key, { label, fullMonth, km: tr.totalKm, start: moStart, end: moEnd });
    }

    const spanDays = Math.max(
      1,
      Math.ceil((tr.endTs - tr.startTs) / 86400000)
    );
    for (let d = 0; d < Math.min(spanDays, 30); d++) {
      daysSet.add(getDayKeyInTz(tr.startTs + d * 86400000, timezone));
    }

    for (const s of tr.stops) {
      countries.add(s.country);
      const cur = cityCounts.get(s.name);
      if (cur) cur.visits += 1;
      else cityCounts.set(s.name, { country: s.country, visits: 1 });
    }
  }

  const byMonth = Array.from(monthMap.entries())
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([key, v]) => ({
      key,
      label: v.label,
      km: v.km,
      start: v.start,
      end: v.end,
    }));

  const topMonthEntry = Array.from(monthMap.values()).sort(
    (a, b) => b.km - a.km
  )[0];
  const topMonthLabel = topMonthEntry ? topMonthEntry.fullMonth : '—';

  const topCities = Array.from(cityCounts.entries())
    .map(([name, v]) => ({ name, country: v.country, visits: v.visits }))
    .sort((a, b) => b.visits - a.visits)
    .slice(0, 8);

  return {
    totalKm,
    totalTrips: activeTrips.length,
    uniqueCities: cityCounts.size,
    uniqueCountries: countries.size,
    byMode,
    byMonth,
    topMonthLabel,
    topCities,
    longestTrip,
    travelDays: daysSet.size,
  };
}
