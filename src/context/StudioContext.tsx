'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  DEFAULT_SETTINGS,
  FILM_STYLES,
  ROUTE_PALETTES,
} from '@/lib/constants';
import { SAMPLE_DATASETS } from '@/lib/datasets';
import { runVideoExport } from '@/lib/exporter';
import { parseUploadedFile } from '@/lib/parser';
import {
  applyPaletteToTrips,
  buildTripsFromPoints,
  computePresetsAndStories,
  computeTripAnalytics,
  createCustomTrip,
  detectPrivacyClusters,
  downsamplePoints,
  scheduleTrips,
} from '@/lib/pipeline';
import {
  boundsToCam,
  getTargetCamera,
  renderStudioFrame,
  type RenderContextData,
} from '@/lib/renderer';
import type {
  CameraState,
  City,
  DatePreset,
  ExportProgress,
  FilmStyleId,
  PrivacyCluster,
  ProjectFile,
  RawPoint,
  RoutePaletteId,
  SampleDatasetId,
  SerializedCustomTrip,
  SidebarSection,
  Story,
  StudioSettings,
  ToastItem,
  TransportMode,
  Trip,
  TripAnalytics,
  WorldBounds,
} from '@/types/studio';

const PREFS_STORAGE_KEY = 'travel_recap_studio_v3_prefs';

interface UndoSnapshot {
  settings: StudioSettings;
  trips: Trip[];
}

export interface StudioContextValue {
  // Core UI State
  settings: StudioSettings;
  activeSection: SidebarSection;
  setActiveSection: (s: SidebarSection) => void;
  hasData: boolean;
  datasetId: SampleDatasetId | 'uploaded' | null;
  rawPoints: RawPoint[];
  filteredPointCount: number;
  anomaliesCleaned: number;
  privacyClusters: PrivacyCluster[];
  datePresets: DatePreset[];
  activeDatePresetId: string;
  customStart: string;
  customEnd: string;
  stories: Story[];
  trips: Trip[];
  activeTrips: Trip[];
  activeKm: number;
  globalBounds: WorldBounds | null;
  analytics: TripAnalytics;
  autoDuration: number;
  routeDuration: number;
  finaleDuration: number;
  posterDuration: number;
  totalDuration: number;
  reducedMotion: boolean;

  // Playback UI State
  isPlaying: boolean;
  playbackSpeed: number;
  markerPhotoName: string;
  manualCameraActive: boolean;
  isFullscreen: boolean;
  debugMode: boolean;

  // Modals & Toasts
  storiesModalOpen: boolean;
  setStoriesModalOpen: (v: boolean) => void;
  shortcutsModalOpen: boolean;
  setShortcutsModalOpen: (v: boolean) => void;
  customTripModalOpen: boolean;
  setCustomTripModalOpen: (v: boolean) => void;
  exportModalOpen: boolean;
  setExportModalOpen: (v: boolean) => void;
  helpGuideOpen: boolean;
  setHelpGuideOpen: (v: boolean) => void;
  exportProgress: ExportProgress;
  toasts: ToastItem[];
  showToast: (msg: string, type?: ToastItem['type']) => void;

  // Refs for 60fps imperative canvas & scrubber access
  canvasRef: React.RefObject<HTMLCanvasElement | null>;
  currentTimeRef: React.MutableRefObject<number>;
  camRef: React.MutableRefObject<CameraState>;
  isPlayingRef: React.MutableRefObject<boolean>;
  isExportingRef: React.MutableRefObject<boolean>;
  playbackSpeedRef: React.MutableRefObject<number>;
  manualCamRef: React.MutableRefObject<CameraState | null>;
  renderDataRef: React.MutableRefObject<RenderContextData>;
  markerPhotoImgRef: React.MutableRefObject<HTMLImageElement | null>;

  // Actions
  updateSettings: (patch: Partial<StudioSettings>, recordUndo?: boolean) => void;
  commitUndoSnapshot: () => void;
  applyFilmStyle: (id: FilmStyleId) => void;
  applyRoutePalette: (id: RoutePaletteId) => void;
  resetDefaults: () => void;
  clearData: () => void;
  selectSampleDataset: (id: SampleDatasetId) => void;
  handleUploadFile: (file: File) => void;
  selectDatePreset: (id: string) => void;
  setCustomDateRange: (start: string, end: string) => void;
  previewStory: (story: Story) => void;

  // Trip actions
  updateTrip: (id: string, patch: Partial<Trip>, recordUndo?: boolean) => void;
  soloTrip: (id: string) => void;
  showAllTrips: () => void;
  jumpToTrip: (trip: Trip) => void;
  jumpTripDelta: (dir: -1 | 1) => void;
  addCustomTrip: (
    stops: City[],
    mode: TransportMode,
    dateIso: string,
    label?: string
  ) => void;
  deleteTrip: (id: string) => void;
  moveTripById: (sourceId: string, targetId: string) => void;
  moveTripStep: (id: string, dir: -1 | 1) => void;

  // Playback / Camera / Media actions
  togglePlay: () => void;
  restartPlayback: () => void;
  seekTo: (sec: number) => void;
  setPlaybackSpeed: (speed: number) => void;
  setManualCamera: (cam: CameraState | null) => void;
  recenterCamera: () => void;
  toggleFullscreen: () => void;
  handleMarkerPhotoUpload: (file: File) => void;
  tripPhotoNames: Record<string, string>;
  tripPhotoThumbs: Record<string, string>;
  handleTripPhotoUpload: (tripId: string, file: File) => void;
  removeTripPhoto: (tripId: string) => void;

  // Project / Export / History
  saveProjectJson: () => void;
  loadProjectJson: (file: File) => void;
  savePosterPng: () => void;
  startVideoExport: () => Promise<void>;
  cancelVideoExport: () => void;
  closeExportModal: () => void;
  canUndo: boolean;
  canRedo: boolean;
  undo: () => void;
  redo: () => void;
}

const StudioContext = createContext<StudioContextValue | null>(null);

export function StudioProvider({ children }: { children: React.ReactNode }) {
  const [settings, setSettings] = useState<StudioSettings>(DEFAULT_SETTINGS);
  const [activeSection, setActiveSection] = useState<SidebarSection>('data');
  const [datasetId, setDatasetId] = useState<SampleDatasetId | 'uploaded' | null>(
    null
  );
  const [rawPoints, setRawPoints] = useState<RawPoint[]>([]);
  const [filteredPointCount, setFilteredPointCount] = useState(0);
  const [anomaliesCleaned, setAnomaliesCleaned] = useState(0);
  const [privacyClusters, setPrivacyClusters] = useState<PrivacyCluster[]>([]);
  const [datePresets, setDatePresets] = useState<DatePreset[]>([]);
  const [activeDatePresetId, setActiveDatePresetId] = useState('full');
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');
  const [stories, setStories] = useState<Story[]>([]);
  const [trips, setTrips] = useState<Trip[]>([]);

  const [isPlaying, setIsPlaying] = useState(true);
  const [playbackSpeed, setPlaybackSpeedState] = useState(1);
  const [markerPhotoName, setMarkerPhotoName] = useState('');
  const [markerPhotoVersion, setMarkerPhotoVersion] = useState(0);
  const [tripPhotoNames, setTripPhotoNames] = useState<Record<string, string>>({});
  const [tripPhotoThumbs, setTripPhotoThumbs] = useState<Record<string, string>>({});
  const [tripPhotoVersion, setTripPhotoVersion] = useState(0);
  const [manualCameraActive, setManualCameraActive] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [debugMode, setDebugMode] = useState(false);

  const [storiesModalOpen, setStoriesModalOpen] = useState(false);
  const [shortcutsModalOpen, setShortcutsModalOpen] = useState(false);
  const [customTripModalOpen, setCustomTripModalOpen] = useState(false);
  const [exportModalOpen, setExportModalOpen] = useState(false);
  const [helpGuideOpen, setHelpGuideOpen] = useState(false);
  const [exportProgress, setExportProgress] = useState<ExportProgress>({
    phase: 'idle',
    percent: 0,
    status: '',
    eta: '',
    meta: '',
    ffmpegCmd: '',
    isWebm: false,
  });
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  // Undo/Redo stacks
  const [undoStack, setUndoStack] = useState<UndoSnapshot[]>([]);
  const [redoStack, setRedoStack] = useState<UndoSnapshot[]>([]);

  // High-frequency imperative refs
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const currentTimeRef = useRef(0);
  const camRef = useRef<CameraState>({ wx: 0.72, wy: 0.46, zoom: 5.2 });
  const manualCamRef = useRef<CameraState | null>(null);
  const isPlayingRef = useRef(true);
  const isExportingRef = useRef(false);
  const cancelExportRef = useRef(false);
  const playbackSpeedRef = useRef(1);
  const markerPhotoImgRef = useRef<HTMLImageElement | null>(null);
  const markerPhotoUrlRef = useRef<string | null>(null);
  const tripPhotoImgsRef = useRef<Record<string, HTMLImageElement>>({});
  const tripPhotoUrlsRef = useRef<Record<string, string>>({});

  // Latest-state refs for side-effect-free updaters
  const settingsRef = useRef(settings);
  settingsRef.current = settings;
  const tripsRef = useRef(trips);
  tripsRef.current = trips;

  const hasData = rawPoints.length > 0 || trips.length > 0;

  const showToast = useCallback(
    (message: string, type: ToastItem['type'] = 'info') => {
      const id = `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-2), { id, message, type }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3600);
    },
    []
  );

  // Schedule & analytics derived once via useMemo (no 60fps recomputation!)
  const schedule = useMemo(
    () => scheduleTrips(trips, settings.durationSetting, settings.endPoster),
    [trips, settings.durationSetting, settings.endPoster]
  );

  const analytics = useMemo(
    () => computeTripAnalytics(schedule.activeTrips, settings.timezone),
    [schedule.activeTrips, settings.timezone]
  );

  const activeKm = analytics.totalKm;

  const renderData: RenderContextData = useMemo(
    () => ({
      settings,
      activeTrips: schedule.activeTrips,
      globalBounds: schedule.globalBounds,
      analytics,
      privacyClusters,
      datePresets,
      activeDatePresetId,
      routeDuration: schedule.routeDuration,
      finaleDuration: schedule.finaleDuration,
      posterDuration: schedule.posterDuration,
      totalDuration: schedule.totalDuration,
      markerPhotoImg: markerPhotoVersion >= 0 ? markerPhotoImgRef.current : null,
      tripPhotoImgs: tripPhotoVersion >= 0 ? tripPhotoImgsRef.current : {},
      reducedMotion,
    }),
    [
      settings,
      schedule,
      analytics,
      privacyClusters,
      datePresets,
      activeDatePresetId,
      markerPhotoVersion,
      tripPhotoVersion,
      reducedMotion,
    ]
  );

  const renderDataRef = useRef<RenderContextData>(renderData);
  renderDataRef.current = renderData;

  const pushUndo = useCallback(
    (curSettings: StudioSettings, curTrips: Trip[]) => {
      setUndoStack((prev) => [
        ...prev.slice(-29),
        { settings: curSettings, trips: curTrips },
      ]);
      setRedoStack([]);
    },
    []
  );

  const commitUndoSnapshot = useCallback(() => {
    pushUndo(settingsRef.current, tripsRef.current);
  }, [pushUndo]);

  // Preview runs at lightweight 720p (~55% fewer pixels than 1080p); exports bump to full res
  const getCanvasDims = useCallback(
    (s: StudioSettings = settingsRef.current, forExport = false) => {
      const [resH] = s.quality.split('-').map(Number);
      const use720 = !forExport || resH === 720;
      const dims: Record<string, [number, number]> = {
        '9:16': use720 ? [720, 1280] : [1080, 1920],
        '1:1': use720 ? [720, 720] : [1080, 1080],
        '16:9': use720 ? [1280, 720] : [1920, 1080],
      };
      return dims[s.aspect] || [720, 1280];
    },
    []
  );

  // Update canvas intrinsic resolution when aspect or quality changes
  useEffect(() => {
    const c = canvasRef.current;
    if (!c) return;
    const [w, h] = getCanvasDims(settings);
    c.width = w;
    c.height = h;
    camRef.current = {
      ...getTargetCamera(currentTimeRef.current, renderDataRef.current, w, h),
    };
  }, [settings.aspect, settings.quality, getCanvasDims]);

  // Read reduced motion & ?debug flag on client mount
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const onMq = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', onMq);

    const params = new URLSearchParams(window.location.search);
    setDebugMode(params.has('debug'));

    return () => {
      mq.removeEventListener('change', onMq);
      if (markerPhotoUrlRef.current) {
        URL.revokeObjectURL(markerPhotoUrlRef.current);
      }
      Object.values(tripPhotoUrlsRef.current).forEach((u) => URL.revokeObjectURL(u));
    };
  }, []);

  // Rebuild trips from raw points + date range
  const rebuildTripsCore = useCallback(
    (
      pts: RawPoint[],
      clusters: PrivacyCluster[],
      curSettings: StudioSettings,
      presets: DatePreset[],
      presetId: string,
      cStart: string,
      cEnd: string,
      preserveCustomTrips: Trip[] = []
    ) => {
      let start = -Infinity;
      let end = Infinity;
      if (presetId === 'custom' && cStart && cEnd) {
        start = Date.parse(`${cStart}T00:00:00Z`);
        end = Date.parse(`${cEnd}T23:59:59Z`);
      } else {
        const p = presets.find((x) => x.id === presetId);
        if (p) {
          start = p.start;
          end = p.end;
        }
      }
      const { trips: built, filteredPointCount: fCount } = buildTripsFromPoints(
        pts,
        clusters,
        curSettings,
        { start, end }
      );
      const merged = [...built, ...preserveCustomTrips];
      setTrips(merged);
      setFilteredPointCount(fCount);
      return merged;
    },
    []
  );

  // Load dataset core
  const loadDatasetCore = useCallback(
    (
      pts: RawPoint[],
      anomalies: number,
      defaultTitle: string | null,
      newDatasetId: SampleDatasetId | 'uploaded',
      overrideSettings?: StudioSettings,
      extraCustomTrips: Trip[] = []
    ) => {
      const nextSettings = overrideSettings
        ? overrideSettings
        : defaultTitle
          ? { ...settingsRef.current, title: defaultTitle }
          : settingsRef.current;

      if (overrideSettings || defaultTitle) {
        setSettings(nextSettings);
      }

      const safePts = downsamplePoints(pts);
      const clusters = detectPrivacyClusters(safePts, nextSettings.timezone);
      const { datePresets: presets, stories: foundStories } =
        computePresetsAndStories(
          safePts,
          clusters,
          nextSettings.outlierFilter,
          nextSettings.unit,
          nextSettings.timezone
        );

      setDatasetId(newDatasetId);
      setRawPoints(safePts);
      setAnomaliesCleaned(anomalies);
      setPrivacyClusters(clusters);
      setDatePresets(presets);
      setStories(foundStories);
      setActiveDatePresetId('full');
      manualCamRef.current = null;
      setManualCameraActive(false);

      const built = rebuildTripsCore(
        safePts,
        clusters,
        nextSettings,
        presets,
        'full',
        '',
        '',
        extraCustomTrips
      );

      currentTimeRef.current = 0;
      const [w, h] = getCanvasDims(nextSettings);
      const sched = scheduleTrips(
        built,
        nextSettings.durationSetting,
        nextSettings.endPoster
      );
      const an = computeTripAnalytics(sched.activeTrips, nextSettings.timezone);
      camRef.current = {
        ...getTargetCamera(
          0,
          {
            settings: nextSettings,
            activeTrips: sched.activeTrips,
            globalBounds: sched.globalBounds,
            analytics: an,
            privacyClusters: clusters,
            datePresets: presets,
            activeDatePresetId: 'full',
            routeDuration: sched.routeDuration,
            finaleDuration: sched.finaleDuration,
            posterDuration: sched.posterDuration,
            totalDuration: sched.totalDuration,
            markerPhotoImg: markerPhotoImgRef.current,
            reducedMotion,
          },
          w,
          h
        ),
      };
      return built;
    },
    [rebuildTripsCore, getCanvasDims, reducedMotion]
  );

  // Restore saved preferences on mount (NO auto-load sample — clean empty first-run state!)
  const initializedRef = useRef(false);
  useEffect(() => {
    if (initializedRef.current) return;
    initializedRef.current = true;
    try {
      const saved = localStorage.getItem(PREFS_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed?.v === 3 && parsed.settings) {
          const restored = { ...DEFAULT_SETTINGS, ...parsed.settings };
          setSettings(restored);
        }
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  // Persist lightweight prefs to localStorage
  useEffect(() => {
    if (!initializedRef.current) return;
    try {
      localStorage.setItem(
        PREFS_STORAGE_KEY,
        JSON.stringify({ v: 3, settings })
      );
    } catch {
      // ignore quota errors
    }
  }, [settings]);

  // Clean, side-effect-free settings updater
  const updateSettings = useCallback(
    (patch: Partial<StudioSettings>, recordUndo = false) => {
      const prev = settingsRef.current;
      if (recordUndo) {
        pushUndo(prev, tripsRef.current);
      }
      const next: StudioSettings = { ...prev, ...patch };
      setSettings(next);

      if (
        rawPoints.length &&
        (patch.outlierFilter !== undefined ||
          patch.unit !== undefined ||
          patch.timezone !== undefined)
      ) {
        const nextClusters =
          patch.timezone !== undefined
            ? detectPrivacyClusters(rawPoints, next.timezone)
            : privacyClusters;
        if (patch.timezone !== undefined) {
          setPrivacyClusters(nextClusters);
        }
        const { datePresets: presets, stories: st } = computePresetsAndStories(
          rawPoints,
          nextClusters,
          next.outlierFilter,
          next.unit,
          next.timezone
        );
        setDatePresets(presets);
        setStories(st);
        if (patch.timezone !== undefined) {
          const customTrips = tripsRef.current.filter((t) => t.isCustom);
          rebuildTripsCore(
            rawPoints,
            nextClusters,
            next,
            presets,
            activeDatePresetId,
            customStart,
            customEnd,
            customTrips
          );
        }
      }

      if (
        rawPoints.length &&
        (patch.minTripDistKm !== undefined || patch.rawLocation !== undefined)
      ) {
        const customTrips = tripsRef.current.filter((t) => t.isCustom);
        rebuildTripsCore(
          rawPoints,
          privacyClusters,
          next,
          datePresets,
          activeDatePresetId,
          customStart,
          customEnd,
          customTrips
        );
      }
    },
    [
      pushUndo,
      rawPoints,
      privacyClusters,
      datePresets,
      activeDatePresetId,
      customStart,
      customEnd,
      rebuildTripsCore,
    ]
  );

  const applyFilmStyle = useCallback(
    (id: FilmStyleId) => {
      const fs = FILM_STYLES[id];
      if (!fs) return;
      pushUndo(settingsRef.current, tripsRef.current);
      setSettings((prev) => ({
        ...prev,
        filmStyle: id,
        mapStyle: fs.map,
        routeColor: fs.routeColor,
        hudLayout: fs.hud,
        cameraMode: fs.camera,
      }));
      setTrips((prev) => applyPaletteToTrips(prev, fs.routeColor));
    },
    [pushUndo]
  );

  const applyRoutePalette = useCallback(
    (id: RoutePaletteId) => {
      pushUndo(settingsRef.current, tripsRef.current);
      setSettings((prev) => ({ ...prev, routeColor: id }));
      setTrips((prev) => applyPaletteToTrips(prev, id));
    },
    [pushUndo]
  );

  const resetDefaults = useCallback(() => {
    pushUndo(settingsRef.current, tripsRef.current);
    setSettings(DEFAULT_SETTINGS);
    if (rawPoints.length) {
      const customTrips = tripsRef.current.filter((t) => t.isCustom);
      rebuildTripsCore(
        rawPoints,
        privacyClusters,
        DEFAULT_SETTINGS,
        datePresets,
        activeDatePresetId,
        customStart,
        customEnd,
        customTrips
      );
    }
  }, [
    pushUndo,
    rawPoints,
    privacyClusters,
    datePresets,
    activeDatePresetId,
    customStart,
    customEnd,
    rebuildTripsCore,
  ]);

  const clearData = useCallback(() => {
    setDatasetId(null);
    setRawPoints([]);
    setFilteredPointCount(0);
    setAnomaliesCleaned(0);
    setPrivacyClusters([]);
    setDatePresets([]);
    setStories([]);
    setTrips([]);
    setActiveDatePresetId('full');
    setCustomStart('');
    setCustomEnd('');
    setUndoStack([]);
    setRedoStack([]);
    setIsFullscreen(false);
    manualCamRef.current = null;
    setManualCameraActive(false);
    currentTimeRef.current = 0;
  }, []);

  const selectSampleDataset = useCallback(
    (id: SampleDatasetId) => {
      const ds = SAMPLE_DATASETS[id];
      loadDatasetCore(ds.build(), 0, ds.defaultTitle, id);
    },
    [loadDatasetCore]
  );

  const handleUploadFile = useCallback(
    (file: File) => {
      if (file.size > 150 * 1024 * 1024) {
        showToast('File is too large (max 150 MB).', 'error');
        return;
      }
      const ext = (file.name.split('.').pop() || '').toLowerCase();
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const text = String(e.target?.result || '');
          const { pts, anomalies } = parseUploadedFile(text, ext);
          if (!pts.length) {
            showToast('No valid coordinates found in this file.', 'error');
            return;
          }
          if (pts.length > 60_000) {
            showToast(
              `Downsampled ${pts.length.toLocaleString()} points to 60,000 for smooth playback.`,
              'info'
            );
          }
          loadDatasetCore(pts, anomalies, 'My Travel Recap', 'uploaded');
        } catch {
          showToast(
            'Could not parse file. Supported: Timeline JSON, GPX, KML, GeoJSON, CSV.',
            'error'
          );
        }
      };
      reader.readAsText(file);
    },
    [loadDatasetCore, showToast]
  );

  const selectDatePreset = useCallback(
    (id: string) => {
      setActiveDatePresetId(id);
      const customTrips = tripsRef.current.filter((t) => t.isCustom);
      rebuildTripsCore(
        rawPoints,
        privacyClusters,
        settingsRef.current,
        datePresets,
        id,
        customStart,
        customEnd,
        customTrips
      );
      currentTimeRef.current = 0;
      manualCamRef.current = null;
      setManualCameraActive(false);
    },
    [rebuildTripsCore, rawPoints, privacyClusters, datePresets, customStart, customEnd]
  );

  const setCustomDateRange = useCallback(
    (start: string, end: string) => {
      setCustomStart(start);
      setCustomEnd(end);
      if (start && end) {
        setActiveDatePresetId('custom');
        const customTrips = tripsRef.current.filter((t) => t.isCustom);
        rebuildTripsCore(
          rawPoints,
          privacyClusters,
          settingsRef.current,
          datePresets,
          'custom',
          start,
          end,
          customTrips
        );
        currentTimeRef.current = 0;
        manualCamRef.current = null;
        setManualCameraActive(false);
      }
    },
    [rebuildTripsCore, rawPoints, privacyClusters, datePresets]
  );

  const previewStory = useCallback(
    (story: Story) => {
      const s = new Date(story.start).toISOString().slice(0, 10);
      const e = new Date(story.end).toISOString().slice(0, 10);
      setStoriesModalOpen(false);
      setCustomDateRange(s, e);
    },
    [setCustomDateRange]
  );

  // Trip actions
  const updateTrip = useCallback(
    (id: string, patch: Partial<Trip>, recordUndo = false) => {
      if (recordUndo) {
        pushUndo(settingsRef.current, tripsRef.current);
      }
      setTrips((prev) =>
        prev.map((t) => (t.id === id ? { ...t, ...patch } : t))
      );
    },
    [pushUndo]
  );

  const soloTrip = useCallback(
    (id: string) => {
      pushUndo(settingsRef.current, tripsRef.current);
      setTrips((prev) => prev.map((t) => ({ ...t, enabled: t.id === id })));
      currentTimeRef.current = 0.45;
      manualCamRef.current = null;
      setManualCameraActive(false);
    },
    [pushUndo]
  );

  const showAllTrips = useCallback(() => {
    pushUndo(settingsRef.current, tripsRef.current);
    setTrips((prev) => prev.map((t) => ({ ...t, enabled: true })));
  }, [pushUndo]);

  const jumpToTrip = useCallback(
    (trip: Trip) => {
      const found = schedule.activeTrips.find((t) => t.id === trip.id);
      if (!found) return;
      currentTimeRef.current = found.tStart + 0.05;
      manualCamRef.current = null;
      setManualCameraActive(false);
      const c = canvasRef.current;
      if (c) {
        camRef.current = {
          ...getTargetCamera(
            currentTimeRef.current,
            renderDataRef.current,
            c.width,
            c.height
          ),
        };
      }
    },
    [schedule.activeTrips]
  );

  const jumpTripDelta = useCallback(
    (dir: -1 | 1) => {
      const list = schedule.activeTrips;
      if (!list.length) return;
      let idx = list.findIndex(
        (t) =>
          currentTimeRef.current >= t.tStart &&
          currentTimeRef.current <= t.tEnd
      );
      if (idx === -1) idx = 0;
      const next = Math.max(0, Math.min(list.length - 1, idx + dir));
      jumpToTrip(list[next]);
    },
    [schedule.activeTrips, jumpToTrip]
  );

  const addCustomTrip = useCallback(
    (stops: City[], mode: TransportMode, dateIso: string, label?: string) => {
      const curSettings = settingsRef.current;
      const curTrips = tripsRef.current;
      const pal =
        ROUTE_PALETTES[curSettings.routeColor] || ROUTE_PALETTES.classic;
      const color = pal[curTrips.length % pal.length];
      const created = createCustomTrip(
        stops,
        mode,
        dateIso,
        color,
        label,
        curSettings.timezone
      );
      if (!created) {
        showToast('Please select at least 2 distinct cities.', 'error');
        return;
      }
      pushUndo(curSettings, curTrips);
      setTrips((prev) => [...prev, created]);
      setCustomTripModalOpen(false);
      setActiveSection('trips');
    },
    [pushUndo, showToast]
  );

  const deleteTrip = useCallback(
    (id: string) => {
      pushUndo(settingsRef.current, tripsRef.current);
      setTrips((prev) => prev.filter((t) => t.id !== id));
    },
    [pushUndo]
  );

  // Move by ID (safe even when search filter is active!)
  const moveTripById = useCallback(
    (sourceId: string, targetId: string) => {
      if (sourceId === targetId) return;
      pushUndo(settingsRef.current, tripsRef.current);
      setTrips((prev) => {
        const sIdx = prev.findIndex((t) => t.id === sourceId);
        const tIdx = prev.findIndex((t) => t.id === targetId);
        if (sIdx === -1 || tIdx === -1) return prev;
        const copy = [...prev];
        const [item] = copy.splice(sIdx, 1);
        copy.splice(tIdx, 0, item);
        return copy;
      });
    },
    [pushUndo]
  );

  const moveTripStep = useCallback(
    (id: string, dir: -1 | 1) => {
      const prev = tripsRef.current;
      const idx = prev.findIndex((t) => t.id === id);
      if (idx === -1) return;
      const targetIdx = idx + dir;
      if (targetIdx < 0 || targetIdx >= prev.length) return;
      moveTripById(id, prev[targetIdx].id);
    },
    [moveTripById]
  );

  // Playback / Audio / Camera controls
  const togglePlay = useCallback(() => {
    const next = !isPlayingRef.current;
    isPlayingRef.current = next;
    setIsPlaying(next);
    if (next) {
      manualCamRef.current = null;
      setManualCameraActive(false);
    }
  }, []);

  const restartPlayback = useCallback(() => {
    currentTimeRef.current = 0;
    manualCamRef.current = null;
    setManualCameraActive(false);
    isPlayingRef.current = true;
    setIsPlaying(true);
    const c = canvasRef.current;
    if (c) {
      camRef.current = {
        ...getTargetCamera(0, renderDataRef.current, c.width, c.height),
      };
    }
  }, []);

  const seekTo = useCallback((sec: number) => {
    const clamped = Math.max(
      0,
      Math.min(renderDataRef.current.totalDuration, sec)
    );
    currentTimeRef.current = clamped;
    manualCamRef.current = null;
    setManualCameraActive(false);
    const c = canvasRef.current;
    if (c) {
      camRef.current = {
        ...getTargetCamera(clamped, renderDataRef.current, c.width, c.height),
      };
    }
  }, []);

  const setPlaybackSpeed = useCallback((speed: number) => {
    playbackSpeedRef.current = speed;
    setPlaybackSpeedState(speed);
  }, []);

  const setManualCamera = useCallback((cam: CameraState | null) => {
    manualCamRef.current = cam;
    setManualCameraActive(cam !== null);
  }, []);

  const recenterCamera = useCallback(() => {
    manualCamRef.current = null;
    setManualCameraActive(false);
  }, []);

  const toggleFullscreen = useCallback(() => {
    setIsFullscreen((prev) => !prev);
  }, []);

  const handleMarkerPhotoUpload = useCallback((file: File) => {
    if (markerPhotoUrlRef.current) {
      URL.revokeObjectURL(markerPhotoUrlRef.current);
    }
    const url = URL.createObjectURL(file);
    markerPhotoUrlRef.current = url;
    const img = new Image();
    img.onload = () => {
      markerPhotoImgRef.current = img;
      setMarkerPhotoName(file.name);
      setMarkerPhotoVersion((v) => v + 1);
    };
    img.src = url;
  }, []);

  const handleTripPhotoUpload = useCallback((tripId: string, file: File) => {
    if (tripPhotoUrlsRef.current[tripId]) {
      URL.revokeObjectURL(tripPhotoUrlsRef.current[tripId]);
    }
    const url = URL.createObjectURL(file);
    tripPhotoUrlsRef.current[tripId] = url;
    const img = new Image();
    img.onload = () => {
      tripPhotoImgsRef.current[tripId] = img;
      setTripPhotoNames((prev) => ({ ...prev, [tripId]: file.name }));
      setTripPhotoThumbs((prev) => ({ ...prev, [tripId]: url }));
      setTripPhotoVersion((v) => v + 1);
    };
    img.src = url;
  }, []);

  const removeTripPhoto = useCallback((tripId: string) => {
    if (tripPhotoUrlsRef.current[tripId]) {
      URL.revokeObjectURL(tripPhotoUrlsRef.current[tripId]);
      delete tripPhotoUrlsRef.current[tripId];
    }
    delete tripPhotoImgsRef.current[tripId];
    setTripPhotoNames((prev) => {
      const next = { ...prev };
      delete next[tripId];
      return next;
    });
    setTripPhotoThumbs((prev) => {
      const next = { ...prev };
      delete next[tripId];
      return next;
    });
    setTripPhotoVersion((v) => v + 1);
  }, []);

  // Full Project Save / Load v3 (includes custom trips, date preset, datasetId, trip order!)
  const saveProjectJson = useCallback(() => {
    const customTrips: SerializedCustomTrip[] = tripsRef.current
      .filter((t) => t.isCustom)
      .map((t) => ({
        stops: t.stops,
        mode: t.mode,
        dateIso: new Date(t.startTs).toISOString().slice(0, 10),
        label: t.label,
        color: t.color,
        enabled: t.enabled,
        weight: t.weight,
      }));

    const proj: ProjectFile = {
      version: 3,
      settings: settingsRef.current,
      datasetId: datasetId && datasetId !== 'uploaded' ? datasetId : undefined,
      activeDatePresetId,
      customStart,
      customEnd,
      tripOrder: tripsRef.current.map((t) => t.id),
      tripOverrides: tripsRef.current.map((t) => ({
        id: t.id,
        enabled: t.enabled,
        color: t.color,
        label: t.label,
        mode: t.mode,
        weight: t.weight,
      })),
      customTrips,
    };

    const blob = new Blob([JSON.stringify(proj, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'travel-recap-project.json';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }, [datasetId, activeDatePresetId, customStart, customEnd]);

  const loadProjectJson = useCallback(
    (file: File) => {
      const reader = new FileReader();
      reader.onload = (ev) => {
        try {
          const p = JSON.parse(String(ev.target?.result || '')) as ProjectFile;
          if (!p.settings) throw new Error('Missing settings');
          const merged = { ...DEFAULT_SETTINGS, ...p.settings };

          const restoredCustom: Trip[] = (p.customTrips || [])
            .map((ct) => {
              const t = createCustomTrip(
                ct.stops,
                ct.mode,
                ct.dateIso,
                ct.color,
                ct.label,
                merged.timezone
              );
              return t ? { ...t, enabled: ct.enabled, weight: ct.weight } : null;
            })
            .filter((x): x is Trip => x !== null);

          if (p.datasetId && SAMPLE_DATASETS[p.datasetId]) {
            const ds = SAMPLE_DATASETS[p.datasetId];
            loadDatasetCore(
              ds.build(),
              0,
              merged.title,
              p.datasetId,
              merged,
              restoredCustom
            );
          } else {
            setSettings(merged);
            if (restoredCustom.length && !rawPoints.length) {
              setTrips(restoredCustom);
            }
          }

          if (p.activeDatePresetId) setActiveDatePresetId(p.activeDatePresetId);
          if (p.customStart) setCustomStart(p.customStart);
          if (p.customEnd) setCustomEnd(p.customEnd);

          if (p.tripOverrides?.length || p.tripOrder?.length) {
            setTrips((prev) => {
              const ovMap = new Map(
                (p.tripOverrides || []).map((o) => [o.id, o])
              );
              const updated = prev.map((t) => {
                const ov = ovMap.get(t.id);
                return ov ? { ...t, ...ov } : t;
              });
              if (p.tripOrder?.length) {
                const orderMap = new Map(
                  p.tripOrder.map((id, idx) => [id, idx])
                );
                updated.sort(
                  (a, b) =>
                    (orderMap.get(a.id) ?? 999) - (orderMap.get(b.id) ?? 999)
                );
              }
              return updated;
            });
          }
        } catch {
          showToast('Invalid project JSON file.', 'error');
        }
      };
      reader.readAsText(file);
    },
    [loadDatasetCore, rawPoints.length, showToast]
  );

  // Poster PNG Export (renders at full requested resolution, restores lightweight preview)
  const savePosterPng = useCallback(async () => {
    const c = canvasRef.current;
    if (!c) return;
    const ctx = c.getContext('2d', { alpha: false });
    if (!ctx) return;

    if (typeof document !== 'undefined' && document.fonts?.ready) {
      try {
        await document.fonts.ready;
      } catch {
        // continue
      }
    }

    const [prevW, prevH] = [c.width, c.height];
    const [expW, expH] = getCanvasDims(settingsRef.current, true);
    c.width = expW;
    c.height = expH;

    const snapshotData: RenderContextData = {
      ...renderDataRef.current,
      settings: { ...renderDataRef.current.settings, endPoster: true },
    };
    const cam = boundsToCam(
      snapshotData.globalBounds,
      c.width,
      c.height,
      snapshotData.settings.privacyMask,
      0.14
    );
    const posterTime =
      snapshotData.routeDuration +
      snapshotData.finaleDuration +
      Math.max(1.5, snapshotData.posterDuration * 0.8);
    renderStudioFrame(ctx, c.width, c.height, posterTime, cam, snapshotData);

    const a = document.createElement('a');
    a.href = c.toDataURL('image/png');
    a.download = 'travel-recap-poster.png';
    a.click();

    c.width = prevW;
    c.height = prevH;
    showToast('Summary image saved!', 'success');
  }, [getCanvasDims, showToast]);

  // 2-Phase Silent Video Export (bumps to full export resolution, then restores 720p preview)
  const startVideoExport = useCallback(async () => {
    const c = canvasRef.current;
    if (isExportingRef.current || !c || !schedule.activeTrips.length) return;

    setExportModalOpen(false);
    isExportingRef.current = true;
    cancelExportRef.current = false;
    const wasPlaying = isPlayingRef.current;
    isPlayingRef.current = false;
    setIsPlaying(false);

    const [prevW, prevH] = [c.width, c.height];
    const [expW, expH] = getCanvasDims(settingsRef.current, true);
    c.width = expW;
    c.height = expH;

    try {
      await runVideoExport(
        c,
        renderDataRef.current,
        () => cancelExportRef.current,
        (prog) => setExportProgress(prog)
      );
      showToast('Your video is ready!', 'success');
    } catch (err) {
      if (err instanceof Error && err.message === 'CANCELLED') {
        showToast('Video export cancelled.', 'info');
      } else {
        showToast('Video export failed.', 'error');
      }
      setExportProgress((p) => ({ ...p, phase: 'idle' }));
    } finally {
      c.width = prevW;
      c.height = prevH;
      isExportingRef.current = false;
      isPlayingRef.current = wasPlaying;
      setIsPlaying(wasPlaying);
    }
  }, [schedule.activeTrips.length, getCanvasDims, showToast]);

  const cancelVideoExport = useCallback(() => {
    cancelExportRef.current = true;
  }, []);

  const closeExportModal = useCallback(() => {
    setExportProgress((p) => ({ ...p, phase: 'idle' }));
  }, []);

  // Undo / Redo (side-effect-free!)
  const undo = useCallback(() => {
    const stack = undoStack;
    if (!stack.length) return;
    const last = stack[stack.length - 1];
    setRedoStack((r) => [
      ...r.slice(-29),
      { settings: settingsRef.current, trips: tripsRef.current },
    ]);
    setUndoStack(stack.slice(0, -1));
    setSettings(last.settings);
    setTrips(last.trips);
  }, [undoStack]);

  const redo = useCallback(() => {
    const stack = redoStack;
    if (!stack.length) return;
    const last = stack[stack.length - 1];
    setUndoStack((u) => [
      ...u.slice(-29),
      { settings: settingsRef.current, trips: tripsRef.current },
    ]);
    setRedoStack(stack.slice(0, -1));
    setSettings(last.settings);
    setTrips(last.trips);
  }, [redoStack]);

  // Global keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (document.activeElement as HTMLElement | null)?.tagName;
      if (tag && ['INPUT', 'TEXTAREA', 'SELECT'].includes(tag)) return;

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
        return;
      }

      if (e.code === 'Space') {
        if (tag === 'BUTTON') return; // let focused button handle Space without double toggle
        e.preventDefault();
        togglePlay();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        seekTo(currentTimeRef.current - 0.5);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        seekTo(currentTimeRef.current + 0.5);
      } else if (e.key === '[') {
        jumpTripDelta(-1);
      } else if (e.key === ']') {
        jumpTripDelta(1);
      } else if (e.key === 'r' || e.key === 'R') {
        restartPlayback();
      } else if (e.key === 'p' || e.key === 'P') {
        savePosterPng();
      } else if (e.key === 'f' || e.key === 'F') {
        toggleFullscreen();
      } else if (e.key === '?') {
        setShortcutsModalOpen((v) => !v);
      } else if (e.key === 'Escape') {
        setStoriesModalOpen(false);
        setShortcutsModalOpen(false);
        setCustomTripModalOpen(false);
        setExportModalOpen(false);
        setHelpGuideOpen(false);
        setIsFullscreen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    togglePlay,
    seekTo,
    jumpTripDelta,
    restartPlayback,
    savePosterPng,
    toggleFullscreen,
    undo,
    redo,
  ]);

  const value: StudioContextValue = {
    settings,
    activeSection,
    setActiveSection,
    hasData,
    datasetId,
    rawPoints,
    filteredPointCount,
    anomaliesCleaned,
    privacyClusters,
    datePresets,
    activeDatePresetId,
    customStart,
    customEnd,
    stories,
    trips,
    activeTrips: schedule.activeTrips,
    activeKm,
    globalBounds: schedule.globalBounds,
    analytics,
    autoDuration: schedule.autoDuration,
    routeDuration: schedule.routeDuration,
    finaleDuration: schedule.finaleDuration,
    posterDuration: schedule.posterDuration,
    totalDuration: schedule.totalDuration,
    reducedMotion,
    isPlaying,
    playbackSpeed,
    markerPhotoName,
    manualCameraActive,
    isFullscreen,
    debugMode,
    storiesModalOpen,
    setStoriesModalOpen,
    shortcutsModalOpen,
    setShortcutsModalOpen,
    customTripModalOpen,
    setCustomTripModalOpen,
    exportModalOpen,
    setExportModalOpen,
    helpGuideOpen,
    setHelpGuideOpen,
    exportProgress,
    toasts,
    showToast,
    canvasRef,
    currentTimeRef,
    camRef,
    isPlayingRef,
    isExportingRef,
    playbackSpeedRef,
    manualCamRef,
    renderDataRef,
    markerPhotoImgRef,
    updateSettings,
    commitUndoSnapshot,
    applyFilmStyle,
    applyRoutePalette,
    resetDefaults,
    clearData,
    selectSampleDataset,
    handleUploadFile,
    selectDatePreset,
    setCustomDateRange,
    previewStory,
    updateTrip,
    soloTrip,
    showAllTrips,
    jumpToTrip,
    jumpTripDelta,
    addCustomTrip,
    deleteTrip,
    moveTripById,
    moveTripStep,
    togglePlay,
    restartPlayback,
    seekTo,
    setPlaybackSpeed,
    setManualCamera,
    recenterCamera,
    toggleFullscreen,
    handleMarkerPhotoUpload,
    tripPhotoNames,
    tripPhotoThumbs,
    handleTripPhotoUpload,
    removeTripPhoto,
    saveProjectJson,
    loadProjectJson,
    savePosterPng,
    startVideoExport,
    cancelVideoExport,
    closeExportModal,
    canUndo: undoStack.length > 0,
    canRedo: redoStack.length > 0,
    undo,
    redo,
  };

  return (
    <StudioContext.Provider value={value}>{children}</StudioContext.Provider>
  );
}

export function useStudio(): StudioContextValue {
  const ctx = useContext(StudioContext);
  if (!ctx) {
    throw new Error('useStudio must be used inside StudioProvider');
  }
  return ctx;
}
