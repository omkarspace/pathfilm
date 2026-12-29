'use client';

import React, { useState } from 'react';
import { ChevronDown, Upload } from 'lucide-react';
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

      {/* Mood Cards with Crisp SVG Route Preview */}
      <div className="space-y-2">
        <h2 className="text-[11px] font-medium uppercase tracking-[0.06em] text-muted-foreground">
          Mood
        </h2>
        <div className="grid grid-cols-2 gap-2">
          {(Object.keys(FILM_STYLES) as FilmStyleId[]).map((key) => {
            const fs = FILM_STYLES[key];
            const active = settings.filmStyle === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => applyFilmStyle(key)}
                className={cn(
                  'p-1.5 rounded-lg border text-left transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                  active
                    ? 'bg-card border-foreground'
                    : 'bg-card/55 border-border hover:bg-card hover:border-foreground/25'
                )}
              >
                <div
                  className={cn(
                    'relative h-12 rounded-md mb-2 bg-gradient-to-br overflow-hidden border border-black/[0.06] dark:border-white/10',
                    fs.grad
                  )}
                >
                  <svg
                    viewBox="0 0 120 48"
                    className="w-full h-full block"
                    aria-hidden="true"
                  >
                    <path
                      d="M 10 38 C 36 34, 42 14, 72 18 C 88 20, 96 10, 110 12"
                      fill="none"
                      stroke={fs.accent}
                      strokeWidth="2.5"
                      strokeLinecap="round"
                    />
                    <circle cx="10" cy="38" r="2.8" fill={fs.accent} />
                    <circle
                      cx="110"
                      cy="12"
                      r="3.2"
                      fill="#ffffff"
                      stroke={fs.accent}
                      strokeWidth="1.8"
                    />
                  </svg>
                </div>
                <div className="px-0.5 text-[12px] font-medium text-foreground truncate">
                  {fs.name}
                </div>
                <div className="px-0.5 text-[11px] text-muted-foreground truncate">
                  {fs.sub}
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
