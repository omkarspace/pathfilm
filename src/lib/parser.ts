import type { RawPoint } from '@/types/studio';

const MIN_VALID_TS = Date.UTC(2000, 0, 1);
const MAX_VALID_TS = Date.UTC(new Date().getUTCFullYear() + 2, 11, 31);

function isValidLatLng(lat: number, lng: number): boolean {
  if (
    !Number.isFinite(lat) ||
    !Number.isFinite(lng) ||
    Math.abs(lat) > 90 ||
    Math.abs(lng) > 180
  ) {
    return false;
  }
  // Reject Null Island (0, 0) glitches
  if (Math.abs(lat) < 0.01 && Math.abs(lng) < 0.01) return false;
  return true;
}

function isValidTs(ts: number): boolean {
  return Number.isFinite(ts) && ts >= MIN_VALID_TS && ts <= MAX_VALID_TS;
}

function haversineQuick(
  a: { lat: number; lng: number },
  b: { lat: number; lng: number }
): number {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const x =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((a.lat * Math.PI) / 180) *
      Math.cos((b.lat * Math.PI) / 180) *
      Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(x));
}

function parseCoordStr(s: unknown): { lat: number; lng: number } | null {
  if (typeof s !== 'string') return null;
  const p = s
    .replace(/geo:/i, '')
    .replace(/°/g, '')
    .trim()
    .split(',');
  if (p.length !== 2) return null;
  const lat = parseFloat(p[0]);
  const lng = parseFloat(p[1]);
  if (!isValidLatLng(lat, lng)) return null;
  return { lat, lng };
}

function cleanPointStream(raw: RawPoint[], startAnomalies: number): {
  pts: RawPoint[];
  anomalies: number;
} {
  let anomalies = startAnomalies;
  const valid = raw.filter((p) => {
    if (!isValidLatLng(p.lat, p.lng) || !isValidTs(p.ts)) {
      anomalies++;
      return false;
    }
    return true;
  });

  valid.sort((a, b) => a.ts - b.ts);

  // Deduplicate identical/near-identical timestamps (< 5s)
  const deduped: RawPoint[] = [];
  for (const pt of valid) {
    const prev = deduped[deduped.length - 1];
    if (prev && Math.abs(pt.ts - prev.ts) < 5000) {
      if (!prev.mode && pt.mode) prev.mode = pt.mode;
      if (pt.isHomeFlag) prev.isHomeFlag = true;
      continue;
    }
    deduped.push(pt);
  }

  // Remove single-point out-and-back GPS glitch spikes across all file formats
  const pts: RawPoint[] = [];
  for (let i = 0; i < deduped.length; i++) {
    if (i > 0 && i < deduped.length - 1) {
      const prev = deduped[i - 1];
      const cur = deduped[i];
      const next = deduped[i + 1];
      const dBack = haversineQuick(prev, next);
      const dOut = haversineQuick(prev, cur);
      const dRet = haversineQuick(cur, next);
      const dtMin = (next.ts - prev.ts) / 60_000;
      if (
        dOut > 5 &&
        dRet > 5 &&
        dBack < Math.min(dOut, dRet) * 0.35 &&
        dtMin < 30
      ) {
        anomalies++;
        continue;
      }
    }
    pts.push(deduped[i]);
  }

  return { pts, anomalies };
}

export function parseUploadedFile(
  rawText: string,
  ext: string
): { pts: RawPoint[]; anomalies: number } {
  // Strip UTF-8 BOM (common in Windows/Excel CSV & exported JSON files)
  const text = rawText.replace(/^\uFEFF/, '');
  const collected: RawPoint[] = [];
  let anomalies = 0;

  if (ext === 'gpx') {
    const doc = new DOMParser().parseFromString(text, 'text/xml');
    if (doc.querySelector('parsererror')) {
      throw new Error('Malformed GPX XML');
    }
    let fallbackTs = Date.parse('2026-01-01T00:00:00Z');
    doc.querySelectorAll('trkpt, rtept, wpt').forEach((n) => {
      const lat = parseFloat(n.getAttribute('lat') || '');
      const lng = parseFloat(n.getAttribute('lon') || '');
      const timeNode = n.querySelector('time');
      const parsedTs = timeNode?.textContent ? Date.parse(timeNode.textContent) : NaN;
      const ts = isValidTs(parsedTs) ? parsedTs : (fallbackTs += 600000);
      if (isValidLatLng(lat, lng)) {
        collected.push({ lat, lng, ts, mode: 'IN_PASSENGER_VEHICLE' });
      } else {
        anomalies++;
      }
    });
  } else if (ext === 'kml') {
    const doc = new DOMParser().parseFromString(text, 'text/xml');
    if (doc.querySelector('parsererror')) {
      throw new Error('Malformed KML XML');
    }
    let t = Date.parse('2026-01-01T00:00:00Z');
    doc.querySelectorAll('coordinates').forEach((n) => {
      (n.textContent || '')
        .trim()
        .split(/\s+/)
        .forEach((tok) => {
          const [lngS, latS] = tok.split(',');
          const lat = parseFloat(latS);
          const lng = parseFloat(lngS);
          if (isValidLatLng(lat, lng)) {
            collected.push({ lat, lng, ts: t, mode: 'IN_PASSENGER_VEHICLE' });
            t += 600000;
          } else if (tok) {
            anomalies++;
          }
        });
    });
    const gxCoords = doc.getElementsByTagName('gx:coord');
    for (let i = 0; i < gxCoords.length; i++) {
      const parts = (gxCoords[i].textContent || '').trim().split(/\s+/);
      const lng = parseFloat(parts[0]);
      const lat = parseFloat(parts[1]);
      if (isValidLatLng(lat, lng)) {
        collected.push({ lat, lng, ts: t, mode: 'IN_PASSENGER_VEHICLE' });
        t += 600000;
      } else {
        anomalies++;
      }
    }
  } else if (ext === 'csv') {
    const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
    if (!lines.length) return { pts: [], anomalies: 0 };

    const first = lines[0];
    const delim = first.includes('\t') ? '\t' : first.includes(';') ? ';' : ',';
    const headerCols = first.split(delim).map((c) => c.trim().replace(/^"|"$/g, '').toLowerCase());
    const hasHeader = headerCols.some((c) =>
      ['lat', 'latitude', 'lng', 'lon', 'longitude'].includes(c)
    );

    const latIdx = hasHeader
      ? Math.max(0, headerCols.findIndex((c) => c === 'lat' || c === 'latitude'))
      : 0;
    const lngIdx = hasHeader
      ? Math.max(1, headerCols.findIndex((c) => c === 'lng' || c === 'lon' || c === 'longitude'))
      : 1;
    const tsIdx = hasHeader
      ? headerCols.findIndex((c) => c.includes('time') || c.includes('date') || c === 'ts')
      : 2;
    const modeIdx = hasHeader
      ? headerCols.findIndex((c) => c.includes('mode') || c.includes('type') || c.includes('activity'))
      : 3;

    let fallbackTs = Date.parse('2026-01-01T00:00:00Z');
    const startIdx = hasHeader ? 1 : 0;

    for (let i = startIdx; i < lines.length; i++) {
      const cols = lines[i].split(delim).map((c) => c.trim().replace(/^"|"$/g, ''));
      const lat = parseFloat(cols[latIdx] ?? '');
      const lng = parseFloat(cols[lngIdx] ?? '');
      if (!isValidLatLng(lat, lng)) {
        anomalies++;
        continue;
      }
      const rawTs = tsIdx >= 0 && cols[tsIdx] ? Date.parse(cols[tsIdx]) : NaN;
      const ts = isValidTs(rawTs) ? rawTs : (fallbackTs += 600000);
      const mode = modeIdx >= 0 && cols[modeIdx] ? cols[modeIdx] : 'IN_PASSENGER_VEHICLE';
      collected.push({ lat, lng, ts, mode });
    }
  } else {
    // JSON: Google Timeline (semanticSegments, timelineObjects, locations) or GeoJSON
    const json = JSON.parse(text);
    if (!json || typeof json !== 'object') {
      throw new Error('Invalid JSON structure');
    }

    if (Array.isArray(json.semanticSegments)) {
      const pathPts: RawPoint[] = [];
      const activitySpans: {
        start: number;
        end: number;
        mode: string;
        sc: { lat: number; lng: number } | null;
        ec: { lat: number; lng: number } | null;
      }[] = [];
      const homeVisits: { lat: number; lng: number }[] = [];

      for (const seg of json.semanticSegments) {
        if (!seg || seg.parking || seg.activity?.parking) {
          anomalies++;
          continue;
        }
        const sTs = Date.parse(seg.startTime || '');
        const eTs = Date.parse(seg.endTime || '') || sTs;

        if (Array.isArray(seg.timelinePath)) {
          for (const pt of seg.timelinePath) {
            const c = parseCoordStr(pt?.point);
            const ts = Date.parse(pt?.time || '') || sTs;
            if (c && isValidTs(ts)) {
              pathPts.push({ lat: c.lat, lng: c.lng, ts, mode: '' });
            } else {
              anomalies++;
            }
          }
        }

        if (seg.visit?.topCandidate?.placeLocation) {
          const c = parseCoordStr(seg.visit.topCandidate.placeLocation.latLng);
          const isHome = /HOME/i.test(seg.visit.topCandidate.semanticType || '');
          if (c && isHome) {
            homeVisits.push(c);
          }
        }

        if (seg.activity && isValidTs(sTs)) {
          let mode = String(seg.activity.topCandidate?.type || '');
          const sc = parseCoordStr(seg.activity.start?.latLng);
          const ec = parseCoordStr(seg.activity.end?.latLng);
          const rawDistKm =
            typeof seg.activity.distanceMeters === 'number'
              ? seg.activity.distanceMeters / 1000
              : sc && ec
                ? haversineQuick(sc, ec)
                : 0;
          const durH = Math.max(0.01, (eTs - sTs) / 3600000);
          const speedKmh = rawDistKm / durH;

          // Filter false-positive Google FLYING labels (e.g. 12 km highway/train sprints)
          if (/FLY/i.test(mode) && (rawDistKm < 150 || speedKmh < 260)) {
            mode = 'IN_PASSENGER_VEHICLE';
            anomalies++;
          }

          activitySpans.push({ start: sTs, end: eTs, mode, sc, ec });
        }
      }

      if (pathPts.length > 0) {
        // Use timelinePath as single geometry source to prevent zig-zagging & duplicate km
        pathPts.sort((a, b) => a.ts - b.ts);
        activitySpans.sort((a, b) => a.start - b.start);

        let aIdx = 0;
        for (const pt of pathPts) {
          while (
            aIdx < activitySpans.length &&
            activitySpans[aIdx].end + 60_000 < pt.ts
          ) {
            aIdx++;
          }
          const act = activitySpans[aIdx];
          if (
            act &&
            pt.ts >= act.start - 60_000 &&
            pt.ts <= act.end + 60_000 &&
            act.mode
          ) {
            pt.mode = act.mode;
          }
          if (homeVisits.some((h) => haversineQuick(h, pt) < 0.8)) {
            pt.isHomeFlag = true;
          }
          collected.push(pt);
        }
      } else {
        for (const act of activitySpans) {
          if (act.sc) collected.push({ lat: act.sc.lat, lng: act.sc.lng, ts: act.start, mode: act.mode });
          if (act.ec) collected.push({ lat: act.ec.lat, lng: act.ec.lng, ts: act.end, mode: act.mode });
        }
      }
    }

    if (Array.isArray(json.timelineObjects)) {
      const legacyActPts: RawPoint[] = [];
      const legacyVisitPts: RawPoint[] = [];
      for (const o of json.timelineObjects) {
        if (o?.activitySegment) {
          const a = o.activitySegment;
          const sTs = Date.parse(a.duration?.startTimestamp || '');
          const eTs = Date.parse(a.duration?.endTimestamp || '') || sTs;
          const mode = String(a.activityType || '');
          if (Array.isArray(a.waypointPath?.waypoints) && a.waypointPath.waypoints.length > 0) {
            const wps = a.waypointPath.waypoints;
            const step = (eTs - sTs) / Math.max(1, wps.length - 1);
            wps.forEach((wp: { latE7?: number; lngE7?: number }, idx: number) => {
              if (wp?.latE7 != null && wp?.lngE7 != null) {
                legacyActPts.push({
                  lat: wp.latE7 / 1e7,
                  lng: wp.lngE7 / 1e7,
                  ts: Math.round(sTs + idx * step),
                  mode,
                });
              }
            });
          } else {
            if (a.startLocation?.latitudeE7 != null && isValidTs(sTs)) {
              legacyActPts.push({
                lat: a.startLocation.latitudeE7 / 1e7,
                lng: a.startLocation.longitudeE7 / 1e7,
                ts: sTs,
                mode,
              });
            }
            if (a.endLocation?.latitudeE7 != null && isValidTs(eTs)) {
              legacyActPts.push({
                lat: a.endLocation.latitudeE7 / 1e7,
                lng: a.endLocation.longitudeE7 / 1e7,
                ts: eTs,
                mode,
              });
            }
          }
        } else if (o?.placeVisit?.location?.latitudeE7 != null) {
          const ts = Date.parse(o.placeVisit.duration?.startTimestamp || '');
          if (isValidTs(ts)) {
            legacyVisitPts.push({
              lat: o.placeVisit.location.latitudeE7 / 1e7,
              lng: o.placeVisit.location.longitudeE7 / 1e7,
              ts,
              mode: 'STILL',
            });
          }
        }
      }
      // Prefer activity/waypoint geometry over visit centroids to avoid zig-zagging
      collected.push(...(legacyActPts.length > 0 ? legacyActPts : legacyVisitPts));
    }

    if (Array.isArray(json.locations)) {
      for (const l of json.locations) {
        if (!l || (typeof l.accuracy === 'number' && l.accuracy > 2000)) {
          anomalies++;
          continue;
        }
        const ts = l.timestamp ? Date.parse(l.timestamp) : parseInt(l.timestampMs, 10);
        if (l.latitudeE7 != null && l.longitudeE7 != null && isValidTs(ts)) {
          collected.push({
            lat: l.latitudeE7 / 1e7,
            lng: l.longitudeE7 / 1e7,
            ts,
            mode: '',
          });
        } else {
          anomalies++;
        }
      }
    }

    const processGeoJsonGeometry = (
      g: { type?: string; coordinates?: unknown },
      tRef: { t: number }
    ) => {
      if (!g) return;
      if (g.type === 'LineString' && Array.isArray(g.coordinates)) {
        for (const coord of g.coordinates as number[][]) {
          if (Array.isArray(coord) && isValidLatLng(coord[1], coord[0])) {
            collected.push({
              lat: coord[1],
              lng: coord[0],
              ts: tRef.t,
              mode: 'IN_PASSENGER_VEHICLE',
            });
            tRef.t += 600000;
          } else {
            anomalies++;
          }
        }
      } else if (g.type === 'MultiLineString' && Array.isArray(g.coordinates)) {
        for (const line of g.coordinates as number[][][]) {
          if (!Array.isArray(line)) continue;
          for (const coord of line) {
            if (Array.isArray(coord) && isValidLatLng(coord[1], coord[0])) {
              collected.push({
                lat: coord[1],
                lng: coord[0],
                ts: tRef.t,
                mode: 'IN_PASSENGER_VEHICLE',
              });
              tRef.t += 600000;
            } else {
              anomalies++;
            }
          }
          // Break separate lines by > 36h so unrelated segments never connect
          tRef.t += 48 * 3600000;
        }
      } else if (g.type === 'Point' && Array.isArray(g.coordinates)) {
        const coord = g.coordinates as number[];
        if (isValidLatLng(coord[1], coord[0])) {
          collected.push({
            lat: coord[1],
            lng: coord[0],
            ts: tRef.t,
            mode: 'IN_PASSENGER_VEHICLE',
          });
          tRef.t += 3600000;
        } else {
          anomalies++;
        }
      }
    };

    if (json.type === 'FeatureCollection' && Array.isArray(json.features)) {
      const tRef = { t: Date.parse('2026-01-01T00:00:00Z') };
      for (const f of json.features) {
        processGeoJsonGeometry(f?.geometry, tRef);
      }
    } else if (json.type === 'Feature' && json.geometry) {
      const tRef = { t: Date.parse('2026-01-01T00:00:00Z') };
      processGeoJsonGeometry(json.geometry, tRef);
    }
  }

  return cleanPointStream(collected, anomalies);
}
