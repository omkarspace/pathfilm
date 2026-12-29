export type FilmStyleId =
  | 'starlight'
  | 'classic'
  | 'voyager'
  | 'midnight'
  | 'bloom'
  | 'noir';

export type MapStyleId =
  | 'satellite'
  | 'night'
  | 'esri'
  | 'natgeo'
  | 'street'
  | 'dark'
  | 'voyager'
  | 'positron'
  | 'vector';

export type RoutePaletteId =
  | 'classic'
  | 'neon'
  | 'sunset'
  | 'gold'
  | 'aurora'
  | 'mono';

export type HudLayoutId = 'editorial' | 'minimal' | 'telemetry' | 'passport';
export type PlaceNamesMode = 'english' | 'short' | 'minimal' | 'hidden';
export type CameraMode = 'steady' | 'dynamic' | 'cinematic' | 'overview';
export type MarkerType = 'ring' | 'auto' | 'emoji' | 'photo';
export type TransportMode = 'car' | 'train' | 'flight' | 'bike';
export type AspectRatio = '9:16' | '1:1' | '16:9';
export type ExportQuality = '720-24' | '720-30' | '1080-30' | '1080-60';
export type DistanceUnit = 'auto' | 'km' | 'mi';
export type SampleDatasetId =
  | 'south_india'
  | 'west_north'
  | 'europe_tour'
  | 'japan_asia';
export type SidebarSection = 'data' | 'look' | 'trips';

export interface RawPoint {
  lat: number;
  lng: number;
  ts: number;
  mode: string;
  isHomeFlag?: boolean;
}

export interface City {
  name: string;
  short: string;
  country: string;
  lat: number;
  lng: number;
  major: boolean;
}

export interface WorldPoint {
  x: number;
  y: number;
}

export interface WorldBounds {
  minWx: number;
  maxWx: number;
  minWy: number;
  maxWy: number;
}

export interface TripEdge {
  from: RawPoint;
  to: RawPoint;
  fromWorld: WorldPoint;
  toWorld: WorldPoint;
  distKm: number;
  dashed: boolean;
  curved: boolean;
  curveSign: number;
  cumStart: number;
  cumEnd: number;
}

export interface Trip {
  id: string;
  enabled: boolean;
  color: string;
  label: string;
  exactDate: string;
  monthDate: string;
  mode: TransportMode;
  weight: number;
  corridorOffsetIdx: number;
  startTs: number;
  endTs: number;
  totalKm: number;
  edges: TripEdge[];
  stops: City[];
  bounds: WorldBounds;
  tStart: number;
  tEnd: number;
  isCustom?: boolean;
}

export interface DatePreset {
  id: string;
  label: string;
  range: string;
  km: number;
  start: number;
  end: number;
}

export interface Story {
  id: string;
  title: string;
  sub: string;
  badge: string;
  start: number;
  end: number;
}

export interface PrivacyCluster {
  lat: number;
  lng: number;
  cityName: string;
}

export interface CameraState {
  wx: number;
  wy: number;
  zoom: number;
}

export interface FilmStyleDef {
  name: string;
  sub: string;
  map: MapStyleId;
  routeColor: RoutePaletteId;
  hud: HudLayoutId;
  camera: CameraMode;
  tint: string;
  accent: string;
  grad: string;
}

export interface MapProviderDef {
  name: string;
  url: ((z: number, x: number, y: number) => string) | null;
  overlay?: (z: number, x: number, y: number) => string;
  maxZ: number;
  filter: string;
  attr: string;
}

export interface StudioSettings {
  filmStyle: FilmStyleId;
  hudLayout: HudLayoutId;
  placeNames: PlaceNamesMode;
  cameraMode: CameraMode;
  markerType: MarkerType;
  markerEmoji: string;
  endPoster: boolean;
  showProgressBar: boolean;
  mapStyle: MapStyleId;
  routeColor: RoutePaletteId;
  keepTrail: boolean;
  corridorOffset: boolean;
  routeGuide: boolean;
  seasonTint: boolean;
  cometTail: boolean;
  vignette: number;
  filmGrain: number;
  lineThickness: number;
  routeGlow: number;
  minTripDistKm: number;
  title: string;
  showHandle: boolean;
  handle: string;
  aspect: AspectRatio;
  durationSetting: string;
  privacyMask: boolean;
  hideDates: boolean;
  quality: ExportQuality;
  bitrateMbps: number;
  outlierFilter: boolean;
  rawLocation: boolean;
  unit: DistanceUnit;
  timezone: string;
}

export interface TripOverride {
  id: string;
  enabled: boolean;
  color: string;
  label: string;
  mode: TransportMode;
  weight: number;
}

export interface SerializedCustomTrip {
  stops: City[];
  mode: TransportMode;
  dateIso: string;
  label: string;
  color: string;
  enabled: boolean;
  weight: number;
}

export interface ProjectFile {
  version: number;
  settings: StudioSettings;
  datasetId?: SampleDatasetId;
  activeDatePresetId?: string;
  customStart?: string;
  customEnd?: string;
  tripOrder?: string[];
  tripOverrides: TripOverride[];
  customTrips?: SerializedCustomTrip[];
}

export interface TripAnalytics {
  totalKm: number;
  totalTrips: number;
  uniqueCities: number;
  uniqueCountries: number;
  byMode: Record<TransportMode, { km: number; count: number }>;
  byMonth: { key: string; label: string; km: number; start: number; end: number }[];
  topMonthLabel: string;
  topCities: { name: string; country: string; visits: number }[];
  longestTrip: Trip | null;
  travelDays: number;
}

export interface ExportProgress {
  phase: 'idle' | 'prewarm' | 'recording' | 'done' | 'error';
  percent: number;
  status: string;
  eta: string;
  meta: string;
  ffmpegCmd: string;
  isWebm: boolean;
}

export interface ToastItem {
  id: string;
  message: string;
  type: 'info' | 'success' | 'error';
}
