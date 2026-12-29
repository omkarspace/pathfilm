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
              pts.push({ lat: c.lat, lng: c.lng, ts, mode: '' });
            }
          }
        }
        if (seg.visit?.topCandidate?.placeLocation) {
          const c = parseCoordStr(seg.visit.topCandidate.placeLocation.latLng);
          if (c && Number.isFinite(sTs)) {
            pts.push({
              lat: c.lat,
              lng: c.lng,
              ts: sTs,
              mode: 'STILL',
              isHomeFlag: /HOME/i.test(seg.visit.topCandidate.semanticType || ''),
            });
          }
        }
        if (seg.activity) {
          const mode = seg.activity.topCandidate?.type || '';
          const sc = parseCoordStr(seg.activity.start?.latLng);
          const ec = parseCoordStr(seg.activity.end?.latLng);
          if (sc && Number.isFinite(sTs)) pts.push({ lat: sc.lat, lng: sc.lng, ts: sTs, mode });
          if (ec && Number.isFinite(eTs)) pts.push({ lat: ec.lat, lng: ec.lng, ts: eTs, mode });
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
