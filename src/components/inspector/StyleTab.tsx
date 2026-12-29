'use client';

import React, { useState } from 'react';
import { Check, ChevronDown, Upload } from 'lucide-react';
import { Select } from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { Slider } from '@/components/ui/slider';
import { Switch } from '@/components/ui/switch';
import { useStudio } from '@/context/StudioContext';
import {
  EMOJI_CHOICES,
  FILM_STYLES,
  MAP_PROVIDERS,
  ROUTE_PALETTES,
} from '@/lib/constants';
import { cn } from '@/lib/utils';
import type {
  CameraMode,
  FilmStyleId,
  HudLayoutId,
  MapStyleId,
  MarkerType,
  PlaceNamesMode,
  RoutePaletteId,
} from '@/types/studio';

const MAP_STYLE_ENTRIES = Object.entries(MAP_PROVIDERS) as [
  MapStyleId,
  (typeof MAP_PROVIDERS)[MapStyleId],
][];

const PALETTE_LABELS: { id: RoutePaletteId; label: string }[] = [
  { id: 'classic', label: 'Vibrant' },
  { id: 'neon', label: 'Electric' },
  { id: 'sunset', label: 'Sunset' },
  { id: 'gold', label: 'Gold' },
  { id: 'aurora', label: 'Aurora' },
  { id: 'mono', label: 'Mono' },
];

const DURATION_OPTIONS = [
  { id: 'auto', label: 'Auto' },
  { id: '15', label: '15s' },
  { id: '30', label: '30s' },
  { id: '60', label: '60s' },
];

type GroupKey = 'map' | 'route' | 'frame';

function AccordionSection({
  title,
  open,
  onToggle,
  children,
}: {
  title: string;
  open: boolean;
  onToggle: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className="border-t border-border pt-3">
      <button
        type="button"
        aria-expanded={open}
        onClick={onToggle}
        className="w-full py-1 flex items-center justify-between text-left cursor-pointer group"
      >
        <span className="text-[11px] font-medium uppercase tracking-[0.06em] text-muted-foreground group-hover:text-foreground transition-colors">
          {title}
        </span>
        <ChevronDown
          className={cn(
            'h-3.5 w-3.5 text-muted-foreground transition-transform duration-150',
            open && 'rotate-180'
          )}
        />
      </button>
      {open ? <div className="pt-3 space-y-4">{children}</div> : null}
    </div>
  );
}

function MoodPreviewArt({ id }: { id: FilmStyleId }) {
  if (id === 'starlight') {
    return (
      <svg viewBox="0 0 180 68" className="w-full h-full block" aria-hidden="true">
        <rect width="180" height="68" fill="#0d2629" />
        <polygon points="0,42 36,36 74,48 112,30 156,42 180,28 180,68 0,68" fill="#091a1d" />
        <path d="M0 16 L180 48 M38 0 L82 68 M120 0 L152 68 M0 52 L140 8" stroke="#1f4c50" strokeWidth="1.2" opacity="0.6" />
        <path d="M8 58 Q48 4 98 30 T174 20" fill="none" stroke="#f5c451" strokeWidth="6" opacity="0.22" strokeLinecap="round" />
        <path d="M8 58 Q48 4 98 30 T174 20" fill="none" stroke="#f5c451" strokeWidth="3.2" strokeLinecap="round" />
        <circle cx="96" cy="29" r="6" fill="#0d2629" stroke="#ffffff" strokeWidth="2.5" />
        <circle cx="96" cy="29" r="3.6" fill="#f5c451" />
        <path d="M26 24 L28 19 L30 24 L35 26 L30 28 L28 33 L26 28 L21 26 Z" fill="#f5c451" opacity="0.85" />
        <path d="M148 14 L149.4 10 L150.8 14 L154.8 15.4 L150.8 16.8 L149.4 20.8 L148 16.8 L144 15.4 Z" fill="#fde68a" opacity="0.85" />
        <path d="M160 44 L161.2 41 L162.4 44 L165.4 45.2 L162.4 46.4 L161.2 49.4 L160 46.4 L157 45.2 Z" fill="#f5c451" opacity="0.65" />
      </svg>
    );
  }
  if (id === 'classic') {
    return (
      <svg viewBox="0 0 180 68" className="w-full h-full block" aria-hidden="true">
        <rect width="180" height="68" fill="#13293d" />
        <polygon points="0,34 40,26 78,44 128,18 168,28 180,14 180,68 0,68" fill="#1d3b3e" />
        <polygon points="108,0 156,0 132,32 96,24" fill="#2c4a3e" opacity="0.7" />
        <path d="M0 44 L180 12 M44 0 L102 68 M130 0 L170 68" stroke="#ffffff" strokeWidth="1" opacity="0.08" />
        <path d="M10 60 Q58 6 106 34 T172 10" fill="none" stroke="#38bdf8" strokeWidth="6" opacity="0.22" strokeLinecap="round" />
        <path d="M10 60 Q58 6 106 34 T172 10" fill="none" stroke="#38bdf8" strokeWidth="3.2" strokeLinecap="round" />
        <circle cx="104" cy="33" r="6" fill="#ffffff" />
        <circle cx="104" cy="33" r="3.6" fill="#ff5f6d" />
      </svg>
    );
  }
  if (id === 'voyager') {
    return (
      <svg viewBox="0 0 180 68" className="w-full h-full block" aria-hidden="true">
        <rect width="180" height="68" fill="#e9dfcc" />
        <polygon points="0,42 52,32 96,54 148,40 180,50 180,68 0,68" fill="#7dd3e4" />
        <polygon points="18,0 74,0 56,28 10,20" fill="#a7cfa4" opacity="0.8" />
        <polygon points="118,0 180,0 180,26 132,18" fill="#a7cfa4" opacity="0.65" />
        <path d="M0 24 L180 56 M40 0 L92 68 M136 0 L110 68" stroke="#ffffff" strokeWidth="1.5" opacity="0.55" />
        <path d="M8 62 Q46 4 98 34 T174 14" fill="none" stroke="#ffffff" strokeWidth="6" strokeLinecap="round" />
        <path d="M8 62 Q46 4 98 34 T174 14" fill="none" stroke="#f97316" strokeWidth="3.2" strokeLinecap="round" />
        <circle cx="96" cy="33" r="6" fill="#ffffff" />
        <circle cx="96" cy="33" r="3.6" fill="#f97316" />
      </svg>
    );
  }
  if (id === 'midnight') {
    return (
      <svg viewBox="0 0 180 68" className="w-full h-full block" aria-hidden="true">
        <rect width="180" height="68" fill="#0d1626" />
        <polygon points="0,48 56,26 108,46 154,32 180,44 180,68 0,68" fill="#09101c" />
        <path d="M0 20 L180 50 M30 0 L96 68 M128 0 L164 68" stroke="#334155" strokeWidth="1" opacity="0.55" />
        <path d="M8 60 Q48 4 98 32 T174 12" fill="none" stroke="#00f5d4" strokeWidth="6.5" opacity="0.28" strokeLinecap="round" />
        <path d="M8 60 Q48 4 98 32 T174 12" fill="none" stroke="#00f5d4" strokeWidth="3.2" strokeLinecap="round" />
        <circle cx="96" cy="31" r="6" fill="#ffffff" />
        <circle cx="96" cy="31" r="3.6" fill="#00bbf9" />
      </svg>
    );
  }
  if (id === 'bloom') {
    return (
      <svg viewBox="0 0 180 68" className="w-full h-full block" aria-hidden="true">
        <rect width="180" height="68" fill="#f7e3e8" />
        <polygon points="0,36 48,50 96,30 142,46 180,32 180,68 0,68" fill="#cfd8df" />
        <path d="M0 24 L180 54 M44 0 L108 68 M132 0 L158 68" stroke="#ffffff" strokeWidth="1.4" opacity="0.55" />
        <path d="M8 60 Q48 6 98 34 T174 14" fill="none" stroke="#ec4899" strokeWidth="5.5" opacity="0.2" strokeLinecap="round" />
        <path d="M8 60 Q48 6 98 34 T174 14" fill="none" stroke="#db2777" strokeWidth="3.2" strokeLinecap="round" />
        <circle cx="96" cy="33" r="6" fill="#ffffff" />
        <circle cx="96" cy="33" r="3.6" fill="#db2777" />
        <circle cx="28" cy="18" r="3.5" fill="#f472b6" opacity="0.6" />
        <circle cx="152" cy="48" r="4" fill="#f472b6" opacity="0.55" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 180 68" className="w-full h-full block" aria-hidden="true">
      <rect width="180" height="68" fill="#081318" />
      <polygon points="0,42 46,24 94,48 144,26 180,38 180,68 0,68" fill="#0d2626" />
      <path d="M0 28 L180 48 M36 0 L84 68 M124 0 L162 68" stroke="#34d399" strokeWidth="0.9" opacity="0.16" />
      <path d="M8 60 Q52 4 100 32 T174 12" fill="none" stroke="#34d399" strokeWidth="6" opacity="0.22" strokeLinecap="round" />
      <path d="M8 60 Q52 4 100 32 T174 12" fill="none" stroke="#34d399" strokeWidth="3.2" strokeLinecap="round" />
      <circle cx="98" cy="31" r="6" fill="#ffffff" />
      <circle cx="98" cy="31" r="3.6" fill="#34d399" />
    </svg>
  );
}

export default function StyleTab() {
  const {
    settings,
    updateSettings,
    commitUndoSnapshot,
    applyFilmStyle,
    applyRoutePalette,
    markerPhotoName,
    handleMarkerPhotoUpload,
  } = useStudio();

  const [openGroup, setOpenGroup] = useState<GroupKey | null>(null);

  const toggleGroup = (g: GroupKey) => {
    setOpenGroup((cur) => (cur === g ? null : g));
  };

  return (
    <div className="space-y-5">
      {/* Quick Video Length Selector */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <h2 className="text-[11px] font-medium uppercase tracking-[0.06em] text-muted-foreground">
            Video length
          </h2>
        </div>
        <div className="grid grid-cols-4 p-0.5 rounded-lg bg-black/[0.05] dark:bg-white/[0.06] border border-border">
          {DURATION_OPTIONS.map((opt) => {
            const active = settings.durationSetting === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                aria-pressed={active}
                onClick={() =>
                  updateSettings({ durationSetting: opt.id }, true)
                }
                className={cn(
                  'h-8 rounded-md text-[12px] font-mono font-medium transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                  active
                    ? 'bg-card text-foreground shadow-sm border border-border/80'
                    : 'text-muted-foreground hover:text-foreground border border-transparent'
                )}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Illustrated Mini-Map Mood Cards */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <h2 className="text-[11px] font-medium uppercase tracking-[0.06em] text-muted-foreground">
            Film styles
          </h2>
          <span className="text-[11px] font-mono text-muted-foreground">
            All free
          </span>
        </div>
        <div className="grid grid-cols-2 gap-2">
          {(Object.keys(FILM_STYLES) as FilmStyleId[]).map((key) => {
            const fs = FILM_STYLES[key];
            const active = settings.filmStyle === key;
            const isDarkCard = key === 'starlight' || key === 'midnight' || key === 'noir';
            return (
              <button
                key={key}
                type="button"
                onClick={() => applyFilmStyle(key)}
                className={cn(
                  'group relative rounded-xl border text-left overflow-hidden transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                  active
                    ? 'border-foreground ring-1 ring-foreground'
                    : 'border-border hover:border-foreground/30'
                )}
              >
                <div className="relative h-[58px] w-full overflow-hidden">
                  <MoodPreviewArt id={key} />
                  {active ? (
                    <span className="absolute top-1.5 right-1.5 h-5 w-5 rounded-full bg-foreground text-background flex items-center justify-center shadow-sm">
                      <Check className="h-3 w-3 stroke-[2.8]" />
                    </span>
                  ) : null}
                </div>
                <div
                  className={cn(
                    'px-2.5 py-2 flex items-center justify-between gap-1',
                    isDarkCard
                      ? 'bg-[#0b1017] text-white'
                      : 'bg-card text-foreground'
                  )}
                >
                  <span className="text-[12px] font-semibold truncate">
                    {fs.name}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Grouped Fine-Tuning Accordions */}
      <div className="space-y-3">
        <AccordionSection
          title="Map & labels"
          open={openGroup === 'map'}
          onToggle={() => toggleGroup('map')}
        >
          <div className="space-y-2">
            <div className="text-[11px] text-muted-foreground">
              Map background
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {MAP_STYLE_ENTRIES.map(([key, prov]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => updateSettings({ mapStyle: key }, true)}
                  className={cn(
                    'h-8 px-2.5 rounded-md border text-[11px] font-medium truncate transition-colors cursor-pointer',
                    key === 'vector' ? 'col-span-2 text-center' : 'text-left',
                    settings.mapStyle === key
                      ? 'bg-card border-foreground text-foreground'
                      : 'bg-card/50 border-border text-muted-foreground hover:text-foreground hover:bg-card'
                  )}
                >
                  {prov.name}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label
                htmlFor="hudLayoutSelect"
                className="block text-[11px] text-muted-foreground mb-1"
              >
                Text style
              </label>
              <Select
                id="hudLayoutSelect"
                value={settings.hudLayout}
                onChange={(e) =>
                  updateSettings(
                    { hudLayout: e.target.value as HudLayoutId },
                    true
                  )
                }
                className="h-8 rounded-md text-[12px]"
              >
                <option value="minimal" className="bg-card text-foreground">
                  Simple
                </option>
                <option value="editorial" className="bg-card text-foreground">
                  Magazine
                </option>
                <option value="passport" className="bg-card text-foreground">
                  Passport
                </option>
                <option value="telemetry" className="bg-card text-foreground">
                  Detailed
                </option>
              </Select>
            </div>
            <div>
              <label
                htmlFor="placeNamesSelect"
                className="block text-[11px] text-muted-foreground mb-1"
              >
                City names
              </label>
              <Select
                id="placeNamesSelect"
                value={settings.placeNames}
                onChange={(e) =>
                  updateSettings(
                    { placeNames: e.target.value as PlaceNamesMode },
                    true
                  )
                }
                className="h-8 rounded-md text-[12px]"
              >
                <option value="minimal" className="bg-card text-foreground">
                  Main cities
                </option>
                <option value="english" className="bg-card text-foreground">
                  All cities
                </option>
                <option value="short" className="bg-card text-foreground">
                  Short names
                </option>
                <option value="hidden" className="bg-card text-foreground">
                  None
                </option>
              </Select>
            </div>
          </div>

          <div className="flex items-center justify-between gap-3">
            <label
              htmlFor="routeGuide"
              className="text-[12px] text-foreground cursor-pointer"
            >
              Show small overview map
            </label>
            <Switch
              id="routeGuide"
              checked={settings.routeGuide}
              onCheckedChange={(v) => updateSettings({ routeGuide: v })}
            />
          </div>
        </AccordionSection>

        <AccordionSection
          title="Route & marker"
          open={openGroup === 'route'}
          onToggle={() => toggleGroup('route')}
        >
          {/* Color Bar Swatches */}
          <div className="space-y-2">
            <div className="text-[11px] text-muted-foreground">Line colors</div>
            <div className="grid grid-cols-3 gap-1.5">
              {PALETTE_LABELS.map((p) => {
                const colors = ROUTE_PALETTES[p.id];
                const active = settings.routeColor === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => applyRoutePalette(p.id)}
                    className={cn(
                      'p-2 rounded-md border text-left transition-colors cursor-pointer space-y-1.5',
                      active
                        ? 'bg-card border-foreground text-foreground'
                        : 'bg-card/50 border-border text-muted-foreground hover:text-foreground hover:bg-card'
                    )}
                  >
                    <div className="h-2 w-full rounded-sm overflow-hidden flex">
                      {colors.slice(0, 4).map((hex, i) => (
                        <span
                          key={i}
                          className="flex-1 h-full"
                          style={{ backgroundColor: hex }}
                        />
                      ))}
                    </div>
                    <div className="text-[11px] font-medium leading-none">
                      {p.label}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Moving Marker */}
          <div className="space-y-2">
            <div className="text-[11px] text-muted-foreground">Moving icon</div>
            <div className="grid grid-cols-4 p-0.5 rounded-lg bg-black/[0.05] dark:bg-white/[0.06] border border-border">
              {(
                [
                  ['ring', 'Dot'],
                  ['auto', 'Auto'],
                  ['emoji', 'Emoji'],
                  ['photo', 'Photo'],
                ] as [MarkerType, string][]
              ).map(([m, label]) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => updateSettings({ markerType: m }, true)}
                  className={cn(
                    'h-7 rounded-md text-[11px] font-medium transition-colors cursor-pointer',
                    settings.markerType === m
                      ? 'bg-card text-foreground shadow-sm border border-border/80'
                      : 'text-muted-foreground hover:text-foreground border border-transparent'
                  )}
                >
                  {label}
                </button>
              ))}
            </div>

            {settings.markerType === 'emoji' ? (
              <div className="flex flex-wrap gap-1 pt-1">
                {EMOJI_CHOICES.map((em) => (
                  <button
                    key={em}
                    type="button"
                    onClick={() => updateSettings({ markerEmoji: em })}
                    className={cn(
                      'w-8 h-8 rounded-md border text-sm flex items-center justify-center transition-colors cursor-pointer',
                      settings.markerEmoji === em
                        ? 'bg-card border-foreground'
                        : 'bg-card/50 border-border hover:bg-card'
                    )}
                  >
                    {em}
                  </button>
                ))}
              </div>
            ) : null}

            {settings.markerType === 'photo' ? (
              <label className="flex h-9 items-center justify-center gap-2 w-full px-3 rounded-md border border-dashed border-border bg-card/50 hover:bg-card text-[12px] text-foreground cursor-pointer transition-colors">
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleMarkerPhotoUpload(f);
                  }}
                />
                <Upload className="h-3.5 w-3.5 text-muted-foreground" />
                <span className="truncate">
                  {markerPhotoName || 'Choose your photo...'}
                </span>
              </label>
            ) : null}
          </div>

          <Separator />

          <div className="space-y-3">
            {[
              {
                id: 'lineThickness',
                label: 'Line thickness',
                valueText: `${settings.lineThickness}`,
                min: 3,
                max: 10,
                step: 0.5,
                value: settings.lineThickness,
                onChange: (v: number) => updateSettings({ lineThickness: v }),
              },
              {
                id: 'routeGlow',
                label: 'Soft glow',
                valueText: `${settings.routeGlow}%`,
                min: 0,
                max: 100,
                step: 1,
                value: settings.routeGlow,
                onChange: (v: number) => updateSettings({ routeGlow: v }),
              },
            ].map((s) => (
              <div key={s.id} className="space-y-1.5">
                <div className="flex justify-between text-[12px]">
                  <label htmlFor={s.id} className="text-muted-foreground">
                    {s.label}
                  </label>
                  <span className="font-mono tabular-nums text-foreground">
                    {s.valueText}
                  </span>
                </div>
                <Slider
                  id={s.id}
                  min={s.min}
                  max={s.max}
                  step={s.step}
                  value={s.value}
                  onPointerDown={commitUndoSnapshot}
                  onValueChange={s.onChange}
                />
              </div>
            ))}
          </div>

          <div className="space-y-3">
            {[
              {
                id: 'keepTrail',
                label: 'Keep lines on map after each trip',
                val: settings.keepTrail,
                onChange: (v: boolean) => updateSettings({ keepTrail: v }),
              },
              {
                id: 'corridorOffset',
                label: 'Keep repeat paths separate',
                val: settings.corridorOffset,
                onChange: (v: boolean) =>
                  updateSettings({ corridorOffset: v }),
              },
              {
                id: 'cometTail',
                label: 'Glowing comet tail',
                val: settings.cometTail,
                onChange: (v: boolean) => updateSettings({ cometTail: v }),
              },
            ].map((t) => (
              <div
                key={t.id}
                className="flex items-center justify-between gap-3"
              >
                <label
                  htmlFor={t.id}
                  className="text-[12px] text-foreground cursor-pointer"
                >
                  {t.label}
                </label>
                <Switch
                  id={t.id}
                  checked={t.val}
                  onCheckedChange={t.onChange}
                />
              </div>
            ))}
          </div>
        </AccordionSection>

        <AccordionSection
          title="Frame & finish"
          open={openGroup === 'frame'}
          onToggle={() => toggleGroup('frame')}
        >
          <div>
            <label
              htmlFor="cameraModeSelect"
              className="block text-[11px] text-muted-foreground mb-1"
            >
              Camera motion
            </label>
            <Select
              id="cameraModeSelect"
              value={settings.cameraMode}
              onChange={(e) =>
                updateSettings(
                  { cameraMode: e.target.value as CameraMode },
                  true
                )
              }
              className="h-8 rounded-md text-[12px]"
            >
              <option value="steady" className="bg-card text-foreground">
                Smooth &amp; calm
              </option>
              <option value="dynamic" className="bg-card text-foreground">
                Zoom out &amp; swoop in
              </option>
              <option value="cinematic" className="bg-card text-foreground">
                Follow closely
              </option>
              <option value="overview" className="bg-card text-foreground">
                Show full map
              </option>
            </Select>
          </div>

          <div className="space-y-3">
            {[
              {
                id: 'endPoster',
                label: 'Show summary card at the end',
                val: settings.endPoster,
                onChange: (v: boolean) =>
                  updateSettings({ endPoster: v }, true),
              },
              {
                id: 'seasonTint',
                label: 'Seasonal color mood',
                val: settings.seasonTint,
                onChange: (v: boolean) => updateSettings({ seasonTint: v }),
              },
              {
                id: 'showProgressBar',
                label: 'Show progress bar',
                val: settings.showProgressBar,
                onChange: (v: boolean) =>
                  updateSettings({ showProgressBar: v }),
              },
            ].map((t) => (
              <div
                key={t.id}
                className="flex items-center justify-between gap-3"
              >
                <label
                  htmlFor={t.id}
                  className="text-[12px] text-foreground cursor-pointer"
                >
                  {t.label}
                </label>
                <Switch
                  id={t.id}
                  checked={t.val}
                  onCheckedChange={t.onChange}
                />
              </div>
            ))}
          </div>

          <Separator />

          <div className="space-y-3">
            {[
              {
                id: 'vignette',
                label: 'Edge shading',
                valueText: `${settings.vignette}%`,
                min: 0,
                max: 100,
                step: 1,
                value: settings.vignette,
                onChange: (v: number) => updateSettings({ vignette: v }),
              },
              {
                id: 'filmGrain',
                label: 'Film texture',
                valueText: `${settings.filmGrain}%`,
                min: 0,
                max: 60,
                step: 1,
                value: settings.filmGrain,
                onChange: (v: number) => updateSettings({ filmGrain: v }),
              },
            ].map((s) => (
              <div key={s.id} className="space-y-1.5">
                <div className="flex justify-between text-[12px]">
                  <label htmlFor={s.id} className="text-muted-foreground">
                    {s.label}
                  </label>
                  <span className="font-mono tabular-nums text-foreground">
                    {s.valueText}
                  </span>
                </div>
                <Slider
                  id={s.id}
                  min={s.min}
                  max={s.max}
                  step={s.step}
                  value={s.value}
                  onPointerDown={commitUndoSnapshot}
                  onValueChange={s.onChange}
                />
              </div>
            ))}
          </div>
        </AccordionSection>
      </div>
    </div>
  );
}
