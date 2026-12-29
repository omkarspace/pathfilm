import type { RawPoint, SampleDatasetId } from '@/types/studio';

function interpLeg(
  a: [number, number],
  b: [number, number],
  steps: number,
  startTs: number,
  endTs: number,
  mode: string
): RawPoint[] {
  const out: RawPoint[] = [];
  for (let i = 0; i <= steps; i++) {
    const u = i / steps;
    const jitter = i === 0 || i === steps ? 0 : Math.sin(u * Math.PI) * 0.05;
    out.push({
      lat: a[0] + (b[0] - a[0]) * u + jitter,
      lng: a[1] + (b[1] - a[1]) * u - jitter * 0.5,
      ts: startTs + (endTs - startTs) * u,
      mode,
    });
  }
  return out;
}

function createBuilder(home: [number, number]) {
  const pts: RawPoint[] = [];
  const addHome = (iso: string) => {
    for (let i = 0; i < 6; i++) {
      pts.push({
        lat: home[0],
        lng: home[1],
        ts: Date.parse(iso) + i * 3600000,
        mode: 'STILL',
        isHomeFlag: true,
      });
    }
  };
  const addRoad = (
    coords: [number, number][],
    startIso: string,
    hrs: number,
    mode = 'IN_PASSENGER_VEHICLE'
  ) => {
    let t = Date.parse(startIso);
    for (let i = 0; i < coords.length - 1; i++) {
      const nt = t + hrs * 3600000;
      pts.push(...interpLeg(coords[i], coords[i + 1], 7, t, nt, mode));
      t = nt;
    }
  };
  const addFlight = (
    a: [number, number],
    b: [number, number],
    startIso: string,
    hrs = 2.5
  ) => {
    const t = Date.parse(startIso);
    pts.push({ lat: a[0], lng: a[1], ts: t, mode: 'FLYING' });
    pts.push({ lat: b[0], lng: b[1], ts: t + hrs * 3600000, mode: 'FLYING' });
  };
  return { pts, addHome, addRoad, addFlight };
}

export function buildSampleSouthIndia(): RawPoint[] {
  const BLR: [number, number] = [12.9716, 77.5946];
  const { pts, addHome, addRoad, addFlight } = createBuilder(BLR);

  addHome('2025-02-01T01:00:00Z');
  addRoad([BLR, [12.2958, 76.6394], BLR], '2025-02-14T06:00:00Z', 4);
  addRoad([BLR, [12.2253, 79.0747], BLR], '2025-03-08T06:00:00Z', 5);
  addRoad(
    [BLR, [11.6854, 76.132], [11.8745, 75.3704], [11.2588, 75.7804], [11.6854, 76.132], BLR],
    '2025-04-10T05:00:00Z',
    8
  );
  addRoad(
    [BLR, [11.0168, 76.9558], [9.9312, 76.2673], [11.0168, 76.9558], BLR],
    '2025-05-16T05:00:00Z',
    7
  );
  addRoad(
    [BLR, [12.2958, 76.6394], [12.3375, 75.8069], BLR],
    '2025-06-20T06:00:00Z',
    5,
    'MOTORCYCLING'
  );
  addRoad([BLR, [17.385, 78.4867], BLR], '2025-07-18T06:00:00Z', 9, 'IN_TRAIN');
  addRoad(
    [BLR, [13.0827, 80.2707], [11.9416, 79.8083], BLR],
    '2025-08-15T05:00:00Z',
    6
  );
  addFlight(BLR, [17.6868, 83.2185], '2025-09-12T07:00:00Z', 2);
  addFlight([17.6868, 83.2185], BLR, '2025-09-16T18:00:00Z', 2);
  addRoad([BLR, [15.335, 76.46], BLR], '2025-10-10T05:00:00Z', 7, 'MOTORCYCLING');
  addRoad(
    [BLR, [11.0168, 76.9558], [10.0889, 77.0595], [9.9312, 76.2673], BLR],
    '2025-11-07T05:00:00Z',
    8
  );
  addFlight(BLR, [11.6234, 92.7265], '2025-12-20T06:00:00Z', 2.8);
  addFlight([11.6234, 92.7265], BLR, '2025-12-27T14:00:00Z', 2.8);
  addRoad(
    [BLR, [14.5479, 74.3188], [15.2993, 74.124], BLR],
    '2026-01-23T05:00:00Z',
    9
  );
  addRoad(
    [BLR, [9.9252, 78.1198], [8.5241, 76.9366], BLR],
    '2026-02-20T05:00:00Z',
    9,
    'IN_TRAIN'
  );
  addFlight(BLR, [17.385, 78.4867], '2026-03-14T06:00:00Z', 1.5);
  addRoad(
    [[17.385, 78.4867], [16.5062, 80.648], [17.6868, 83.2185]],
    '2026-03-15T06:00:00Z',
    7
  );
  addFlight([17.6868, 83.2185], BLR, '2026-03-19T19:00:00Z', 2);

  return pts;
}

export function buildSampleWestNorth(): RawPoint[] {
  const PNQ: [number, number] = [18.5204, 73.8567];
  const { pts, addHome, addRoad, addFlight } = createBuilder(PNQ);

  addHome('2026-01-10T01:00:00Z');
  addRoad([PNQ, [18.7546, 73.4062], [19.076, 72.8777], PNQ], '2026-02-06T06:00:00Z', 3);
  addRoad(
    [PNQ, [17.6805, 74.0183], [16.705, 74.2433], [15.2993, 74.124], PNQ],
    '2026-03-12T06:00:00Z',
    6,
    'MOTORCYCLING'
  );
  addRoad(
    [PNQ, [19.076, 72.8777], [21.1702, 72.8311], [23.0225, 72.5714], [24.5854, 73.7125], [26.9124, 75.7873]],
    '2026-04-04T05:00:00Z',
    12,
    'IN_TRAIN'
  );
  addFlight([26.9124, 75.7873], PNQ, '2026-04-12T10:00:00Z', 2);
  addFlight(PNQ, [28.6139, 77.209], '2026-05-12T06:00:00Z', 2.2);
  addRoad(
    [[28.6139, 77.209], [30.7333, 76.7794], [32.2432, 77.1892], [34.1526, 77.5771], [32.2432, 77.1892], [28.6139, 77.209]],
    '2026-05-13T07:00:00Z',
    24,
    'MOTORCYCLING'
  );
  addFlight([28.6139, 77.209], PNQ, '2026-05-21T18:00:00Z', 2.2);
  addFlight(PNQ, [25.3176, 82.9739], '2026-10-14T06:00:00Z', 2);
  addRoad([[25.3176, 82.9739], [22.5726, 88.3639]], '2026-10-15T06:00:00Z', 10, 'IN_TRAIN');
  addFlight([22.5726, 88.3639], PNQ, '2026-10-19T18:00:00Z', 2.5);
  addRoad([PNQ, [15.335, 76.46], [14.5479, 74.3188], PNQ], '2026-12-20T06:00:00Z', 9);
  return pts;
}

export function buildSampleEuropeTour(): RawPoint[] {
  const LON: [number, number] = [51.5072, -0.1276];
  const { pts, addHome, addRoad, addFlight } = createBuilder(LON);

  addHome('2025-03-01T01:00:00Z');
  // 1. Eurostar Paris & Lyon
  addRoad([LON, [48.8566, 2.3522], [45.764, 4.8357], [48.8566, 2.3522], LON], '2025-03-14T08:00:00Z', 5, 'IN_TRAIN');
  // 2. Amsterdam & Brussels Spring
  addRoad([LON, [50.8503, 4.3517], [52.3676, 4.9041], LON], '2025-04-18T08:00:00Z', 5, 'IN_TRAIN');
  // 3. Swiss Alps & Northern Italy
  addFlight(LON, [47.3769, 8.5417], '2025-05-22T07:00:00Z', 1.8);
  addRoad([[47.3769, 8.5417], [46.6863, 7.8632], [45.4642, 9.19], [45.4408, 12.3155]], '2025-05-23T08:00:00Z', 6, 'IN_TRAIN');
  addFlight([45.4408, 12.3155], LON, '2025-05-30T17:00:00Z', 2.2);
  // 4. Iberian Coast: Barcelona & Lisbon
  addFlight(LON, [41.3874, 2.1686], '2025-07-04T07:00:00Z', 2.2);
  addRoad([[41.3874, 2.1686], [40.4168, -3.7038], [38.7223, -9.1393]], '2025-07-06T08:00:00Z', 7, 'IN_PASSENGER_VEHICLE');
  addFlight([38.7223, -9.1393], LON, '2025-07-13T16:00:00Z', 2.5);
  // 5. Mediterranean Classic: Rome & Florence
  addFlight(LON, [41.9028, 12.4964], '2025-08-19T07:00:00Z', 2.5);
  addRoad([[41.9028, 12.4964], [43.7696, 11.2558], [41.9028, 12.4964]], '2025-08-21T09:00:00Z', 4, 'IN_TRAIN');
  addFlight([41.9028, 12.4964], LON, '2025-08-26T18:00:00Z', 2.5);
  // 6. Central Europe Rail: Prague & Vienna
  addFlight(LON, [50.0755, 14.4378], '2025-10-03T07:00:00Z', 2.0);
  addRoad([[50.0755, 14.4378], [48.2082, 16.3738], [47.4979, 19.0402]], '2025-10-05T08:00:00Z', 5, 'IN_TRAIN');
  addFlight([47.4979, 19.0402], LON, '2025-10-11T19:00:00Z', 2.5);
  // 7. Iceland Northern Lights
  addFlight(LON, [64.1466, -21.9426], '2025-11-20T08:00:00Z', 3.1);
  addFlight([64.1466, -21.9426], LON, '2025-11-25T15:00:00Z', 3.1);

  return pts;
}

export function buildSampleJapanAsia(): RawPoint[] {
  const TYO: [number, number] = [35.6762, 139.6503];
  const { pts, addHome, addRoad, addFlight } = createBuilder(TYO);

  addHome('2026-01-05T01:00:00Z');
  // 1. Hakone & Mt Fuji Loop
  addRoad([TYO, [35.2324, 139.1069], TYO], '2026-02-07T07:00:00Z', 3, 'IN_PASSENGER_VEHICLE');
  // 2. Sapporo Snow Festival
  addFlight(TYO, [43.0618, 141.3545], '2026-02-20T08:00:00Z', 1.8);
  addFlight([43.0618, 141.3545], TYO, '2026-02-25T17:00:00Z', 1.8);
  // 3. Cherry Blossom Shinkansen: Kyoto, Osaka, Hiroshima
  addRoad(
    [TYO, [35.1815, 136.9066], [35.0116, 135.7681], [34.6937, 135.5023], [34.3853, 132.4553], [35.0116, 135.7681], TYO],
    '2026-04-02T07:00:00Z',
    6,
    'IN_TRAIN'
  );
  // 4. Seoul & Busan Sprint
  addFlight(TYO, [37.5665, 126.978], '2026-05-15T08:00:00Z', 2.4);
  addRoad([[37.5665, 126.978], [35.1796, 129.0756], [37.5665, 126.978]], '2026-05-17T08:00:00Z', 5, 'IN_TRAIN');
  addFlight([37.5665, 126.978], TYO, '2026-05-22T18:00:00Z', 2.4);
  // 5. Okinawa Summer Escape
  addFlight(TYO, [26.2124, 127.6809], '2026-07-18T08:00:00Z', 2.8);
  addFlight([26.2124, 127.6809], TYO, '2026-07-24T16:00:00Z', 2.8);
  // 6. Taipei Autumn Food Tour
  addFlight(TYO, [25.033, 121.5654], '2026-10-09T09:00:00Z', 3.4);
  addFlight([25.033, 121.5654], TYO, '2026-10-15T17:00:00Z', 3.4);

  return pts;
}

export const SAMPLE_DATASETS: Record<
  SampleDatasetId,
  { label: string; defaultTitle: string; build: () => RawPoint[] }
> = {
  south_india: {
    label: 'South India 2025–26 (14 trips)',
    defaultTitle: 'South India 2025–26',
    build: buildSampleSouthIndia,
  },
  west_north: {
    label: 'West & North India 2026 (6 trips)',
    defaultTitle: 'West & North India 2026',
    build: buildSampleWestNorth,
  },
  europe_tour: {
    label: 'Europe Grand Tour 2025 (7 trips)',
    defaultTitle: 'Europe Grand Tour 2025',
    build: buildSampleEuropeTour,
  },
  japan_asia: {
    label: 'Japan & East Asia 2026 (6 trips)',
    defaultTitle: 'Japan & East Asia 2026',
    build: buildSampleJapanAsia,
  },
};
