import type { RawPoint } from '@/types/studio';

function parseCoordStr(s: unknown): { lat: number; lng: number } | null {
  if (typeof s !== 'string') return null;
  const p = s.replace(/geo:/i, '').replace(/°/g, '').split(',');
  if (p.length !== 2) return null;
  const lat = parseFloat(p[0]);
  const lng = parseFloat(p[1]);
  if (
    !Number.isFinite(lat) ||
    !Number.isFinite(lng) ||
    Math.abs(lat) > 90 ||
    Math.abs(lng) > 180
  ) {
    return null;
  }
  if (Math.abs(lat) < 0.01 && Math.abs(lng) < 0.01) return null; // Null-island filter
  return { lat, lng };
}

export function parseUploadedFile(
  text: string,
  ext: string
): { pts: RawPoint[]; anomalies: number } {
  const pts: RawPoint[] = [];
  let anomalies = 0;

  if (ext === 'gpx') {
    const doc = new DOMParser().parseFromString(text, 'text/xml');
    let fallbackTs = Date.parse('2026-01-01T00:00:00Z');
    doc.querySelectorAll('trkpt, rtept, wpt').forEach((n) => {
      const lat = parseFloat(n.getAttribute('lat') || '');
      const lng = parseFloat(n.getAttribute('lon') || '');
      const timeNode = n.querySelector('time');
      const ts = timeNode?.textContent
        ? Date.parse(timeNode.textContent)
        : (fallbackTs += 600000);
      if (Number.isFinite(lat) && Number.isFinite(lng) && Number.isFinite(ts)) {
        if (Math.abs(lat) < 0.01 && Math.abs(lng) < 0.01) {
          anomalies++;
          return;
        }
        pts.push({ lat, lng, ts, mode: 'IN_PASSENGER_VEHICLE' });
      }
    });
  } else if (ext === 'kml') {
    const doc = new DOMParser().parseFromString(text, 'text/xml');
    let t = Date.parse('2026-01-01T00:00:00Z');
    doc.querySelectorAll('coordinates').forEach((n) => {
      (n.textContent || '')
        .trim()
        .split(/\s+/)
        .forEach((tok) => {
          const [lngS, latS] = tok.split(',');
          const lat = parseFloat(latS);
          const lng = parseFloat(lngS);
          if (Number.isFinite(lat) && Number.isFinite(lng)) {
            pts.push({ lat, lng, ts: t, mode: 'IN_PASSENGER_VEHICLE' });
            t += 600000;
          }
        });
    });
    // Support gx:coord (lng lat alt)
    const gxCoords = doc.getElementsByTagName('gx:coord');
    for (let i = 0; i < gxCoords.length; i++) {
      const parts = (gxCoords[i].textContent || '').trim().split(/\s+/);
      const lng = parseFloat(parts[0]);
      const lat = parseFloat(parts[1]);
      if (Number.isFinite(lat) && Number.isFinite(lng)) {
        pts.push({ lat, lng, ts: t, mode: 'IN_PASSENGER_VEHICLE' });
        t += 600000;
      }
    }
  } else if (ext === 'csv') {
    const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
    let fallbackTs = Date.parse('2026-01-01T00:00:00Z');
    const header = lines[0]?.toLowerCase() || '';
    const startIdx = header.includes('lat') ? 1 : 0;
    for (let i = startIdx; i < lines.length; i++) {
      const cols = lines[i].split(',').map((c) => c.trim());
      const lat = parseFloat(cols[0]);
      const lng = parseFloat(cols[1]);
      const ts = cols[2] ? Date.parse(cols[2]) : (fallbackTs += 600000);
      const mode = cols[3] || 'IN_PASSENGER_VEHICLE';
      if (Number.isFinite(lat) && Number.isFinite(lng) && Number.isFinite(ts)) {
        pts.push({ lat, lng, ts, mode });
      }
    }
  } else {
    // JSON: Google Timeline (semanticSegments, timelineObjects, locations) or GeoJSON
    const json = JSON.parse(text);

    if (Array.isArray(json.semanticSegments)) {
      const pathPts: RawPoint[] = [];
      const activitySpans: {
        start: number;
        end: number;
        mode: string;
        sc: { lat: number; lng: number } | null;
        ec: { lat: number; lng: number } | null;
        distKm: number;
      }[] = [];
      const homeVisits: { lat: number; lng: number }[] = [];

      const haversineQuick = (
        a: { lat: number; lng: number },
        b: { lat: number; lng: number }
      ) => {
        const R = 6371;
        const dLat = ((b.lat - a.lat) * Math.PI) / 180;
        const dLng = ((b.lng - a.lng) * Math.PI) / 180;
        const x =
          Math.sin(dLat / 2) ** 2 +
          Math.cos((a.lat * Math.PI) / 180) *
            Math.cos((b.lat * Math.PI) / 180) *
            Math.sin(dLng / 2) ** 2;
        return 2 * R * Math.asin(Math.sqrt(x));
      };

      for (const seg of json.semanticSegments) {
        if (!seg || seg.parking || seg.activity?.parking) {
          anomalies++;
          continue;
        }
        const sTs = Date.parse(seg.startTime || '');
        const eTs = Date.parse(seg.endTime || '') || sTs;

        if (Array.isArray(seg.timelinePath)) {
          for (const pt of seg.timelinePath) {
            const c = parseCoordStr(pt.point);
            const ts = Date.parse(pt.time || '') || sTs;
            if (c && Number.isFinite(ts)) {
              pathPts.push({ lat: c.lat, lng: c.lng, ts, mode: '' });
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

        if (seg.activity && Number.isFinite(sTs)) {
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

          // Filter out false-positive Google FLYING labels (e.g. 12 km highway/train sprints)
          if (/FLY/i.test(mode) && (rawDistKm < 150 || speedKmh < 260)) {
            mode = 'IN_PASSENGER_VEHICLE';
            anomalies++;
          }

          activitySpans.push({
            start: sTs,
            end: eTs,
            mode,
            sc,
            ec,
            distKm: rawDistKm,
          });
        }
      }

      if (pathPts.length > 0) {
        // Use timelinePath as the single geometry source to prevent zig-zagging & duplicate km
        pathPts.sort((a, b) => a.ts - b.ts);
        activitySpans.sort((a, b) => a.start - b.start);

        // Deduplicate near-identical timestamps & enrich each point's mode from overlapping activity
        let aIdx = 0;
        const deduped: RawPoint[] = [];
        for (const pt of pathPts) {
          const prev = deduped[deduped.length - 1];
          if (prev && Math.abs(pt.ts - prev.ts) < 5000) continue;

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

          deduped.push(pt);
        }

        // Remove single-point out-and-back GPS glitch spikes (jump away & immediately back)
        for (let i = 0; i < deduped.length; i++) {
          if (i > 0 && i < deduped.length - 1) {
            const prev = deduped[i - 1];
            const cur = deduped[i];
            const next = deduped[i + 1];
            const dBack = haversineQuick(prev, next);
            const dOut = haversineQuick(prev, cur);
            const dRet = haversineQuick(cur, next);
            const dtMin = (next.ts - prev.ts) / 60_000;
            if (dOut > 5 && dRet > 5 && dBack < Math.min(dOut, dRet) * 0.35 && dtMin < 30) {
              anomalies++;
              continue;
            }
          }
          pts.push(deduped[i]);
        }
      } else {
        // Fallback when a file has no timelinePath entries at all
        for (const act of activitySpans) {
          if (act.sc) pts.push({ lat: act.sc.lat, lng: act.sc.lng, ts: act.start, mode: act.mode });
          if (act.ec) pts.push({ lat: act.ec.lat, lng: act.ec.lng, ts: act.end, mode: act.mode });
        }
      }
    }

    if (Array.isArray(json.timelineObjects)) {
      for (const o of json.timelineObjects) {
        if (o.placeVisit?.location?.latitudeE7 != null) {
          const ts = Date.parse(o.placeVisit.duration?.startTimestamp || '');
          if (Number.isFinite(ts)) {
            pts.push({
              lat: o.placeVisit.location.latitudeE7 / 1e7,
              lng: o.placeVisit.location.longitudeE7 / 1e7,
              ts,
              mode: 'STILL',
            });
          }
        }
        if (o.activitySegment) {
          const a = o.activitySegment;
          const sTs = Date.parse(a.duration?.startTimestamp || '');
          const eTs = Date.parse(a.duration?.endTimestamp || '') || sTs;
          if (a.startLocation && Number.isFinite(sTs)) {
            pts.push({
              lat: a.startLocation.latitudeE7 / 1e7,
              lng: a.startLocation.longitudeE7 / 1e7,
              ts: sTs,
              mode: a.activityType || '',
            });
          }
          if (a.endLocation && Number.isFinite(eTs)) {
            pts.push({
              lat: a.endLocation.latitudeE7 / 1e7,
              lng: a.endLocation.longitudeE7 / 1e7,
              ts: eTs,
              mode: a.activityType || '',
            });
          }
        }
      }
    }

    if (Array.isArray(json.locations)) {
      for (const l of json.locations) {
        if (l.accuracy && l.accuracy > 2000) {
          anomalies++;
          continue;
        }
        const ts = l.timestamp ? Date.parse(l.timestamp) : parseInt(l.timestampMs, 10);
        if (l.latitudeE7 != null && Number.isFinite(ts)) {
          pts.push({
            lat: l.latitudeE7 / 1e7,
            lng: l.longitudeE7 / 1e7,
            ts,
            mode: '',
          });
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
          pts.push({
            lat: coord[1],
            lng: coord[0],
            ts: tRef.t,
            mode: 'IN_PASSENGER_VEHICLE',
          });
          tRef.t += 600000;
        }
      } else if (g.type === 'MultiLineString' && Array.isArray(g.coordinates)) {
        for (const line of g.coordinates as number[][][]) {
          for (const coord of line) {
            pts.push({
              lat: coord[1],
              lng: coord[0],
              ts: tRef.t,
              mode: 'IN_PASSENGER_VEHICLE',
            });
            tRef.t += 600000;
          }
        }
      } else if (g.type === 'Point' && Array.isArray(g.coordinates)) {
        const coord = g.coordinates as number[];
        pts.push({
          lat: coord[1],
          lng: coord[0],
          ts: tRef.t,
          mode: 'IN_PASSENGER_VEHICLE',
        });
        tRef.t += 3600000;
      }
    };

    if (json.type === 'FeatureCollection' && Array.isArray(json.features)) {
      const tRef = { t: Date.parse('2026-01-01T00:00:00Z') };
      for (const f of json.features) {
        processGeoJsonGeometry(f.geometry, tRef);
      }
    } else if (json.type === 'Feature' && json.geometry) {
      const tRef = { t: Date.parse('2026-01-01T00:00:00Z') };
      processGeoJsonGeometry(json.geometry, tRef);
    }
  }

  pts.sort((a, b) => a.ts - b.ts);
  return { pts, anomalies };
}
