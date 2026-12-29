'use client';

import React, { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  ChevronDown,
  Copy,
  Film,
  ImageDown,
  Plus,
  Search,
  ShieldCheck,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { Switch } from '@/components/ui/switch';
import { useStudio } from '@/context/StudioContext';
import { CITIES } from '@/lib/constants';
import { fmtDist } from '@/lib/geo';
import { cn } from '@/lib/utils';
import type {
  AspectRatio,
  City,
  DistanceUnit,
  ExportQuality,
  TransportMode,
} from '@/types/studio';

export default function Modals() {
  const {
    settings,
    updateSettings,
    autoDuration,
    totalDuration,
    analytics,
    activeTrips,
    stories,
    storiesModalOpen,
    setStoriesModalOpen,
    previewStory,
    shortcutsModalOpen,
    setShortcutsModalOpen,
    customTripModalOpen,
    setCustomTripModalOpen,
    exportModalOpen,
    setExportModalOpen,
    helpGuideOpen,
    setHelpGuideOpen,
    addCustomTrip,
    savePosterPng,
    startVideoExport,
    exportProgress,
    cancelVideoExport,
    closeExportModal,
    toasts,
    showToast,
  } = useStudio();

  const [exportKind, setExportKind] = useState<'video' | 'poster'>('video');
  const [advOpen, setAdvOpen] = useState(false);

  const [cityQuery, setCityQuery] = useState('');
  const [selectedStops, setSelectedStops] = useState<City[]>([]);
  const [tripMode, setTripMode] = useState<TransportMode>('flight');
  const [tripDate, setTripDate] = useState('2026-06-15');
  const [tripLabel, setTripLabel] = useState('');

  const matchingCities = useMemo(() => {
    const q = cityQuery.trim().toLowerCase();
    if (!q) return CITIES.slice(0, 12);
    return CITIES.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.country.toLowerCase().includes(q) ||
        c.short.toLowerCase().includes(q)
    ).slice(0, 15);
  }, [cityQuery]);

  const handleCreateCustomTrip = () => {
    if (selectedStops.length < 2) {
      showToast('Pick at least 2 cities to create a trip.', 'error');
      return;
    }
    addCustomTrip(selectedStops, tripMode, tripDate, tripLabel);
    setSelectedStops([]);
    setTripLabel('');
    setCityQuery('');
  };

  const copyCaption = async () => {
    const caption = `${settings.title || 'Pathfilm Recap'}: ${analytics.totalTrips} trips, ${fmtDist(analytics.totalKm, settings.unit)} across ${analytics.uniqueCities} cities. Made with Pathfilm #Pathfilm #Travel`;
    try {
      await navigator.clipboard.writeText(caption);
      showToast('Caption copied.', 'success');
    } catch {
      showToast('Could not copy caption.', 'error');
    }
  };

  const copyFfmpeg = async () => {
    try {
      await navigator.clipboard.writeText(exportProgress.ffmpegCmd);
      showToast('Copied command.', 'success');
    } catch {
      showToast('Could not copy. Please select the command manually.', 'error');
    }
  };

  return (
    <>
      {/* Minimal Toasts */}
      <div
        aria-live="polite"
        className="fixed top-16 right-4 z-[95] flex flex-col gap-2 pointer-events-none max-w-sm"
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            className={cn(
              'animate-dialog-in bg-card border border-border shadow-lg pointer-events-auto px-3.5 py-2.5 rounded-lg text-[13px] font-medium',
              t.type === 'success'
                ? 'text-emerald-700 dark:text-emerald-300'
                : t.type === 'error'
                  ? 'text-red-700 dark:text-red-300'
                  : 'text-foreground'
            )}
          >
            {t.message}
          </div>
        ))}
      </div>

      {/* SAVE VIDEO / POSTER DIALOG */}
      <Dialog
        open={exportModalOpen}
        onOpenChange={setExportModalOpen}
        title="Save your recap"
        description="Download a ready-to-share video or a printable summary image."
        footer={
          <>
            <span className="text-[12px] text-muted-foreground tabular-nums">
              {exportKind === 'video'
                ? `About ${Math.round(totalDuration)} seconds`
                : 'High-quality image'}
            </span>
            {exportKind === 'video' ? (
              <Button
                disabled={!activeTrips.length}
                onClick={startVideoExport}
                className="px-5 rounded-lg"
              >
                Download video
              </Button>
            ) : (
              <Button
                onClick={async () => {
                  setExportModalOpen(false);
                  await savePosterPng();
                }}
                className="px-5 rounded-lg"
              >
                Download image
              </Button>
            )}
          </>
        }
      >
        <div className="space-y-5">
          {/* Video / Image Switcher */}
          <div className="grid grid-cols-2 p-0.5 rounded-lg bg-black/[0.05] dark:bg-white/[0.06] border border-border">
            <button
              type="button"
              onClick={() => setExportKind('video')}
              className={cn(
                'h-9 rounded-md text-[13px] font-medium flex items-center justify-center gap-1.5 transition-colors cursor-pointer',
                exportKind === 'video'
                  ? 'bg-card text-foreground shadow-sm border border-border/80'
                  : 'text-muted-foreground hover:text-foreground border border-transparent'
              )}
            >
              <Film className="h-4 w-4" />
              <span>Video</span>
            </button>
            <button
              type="button"
              onClick={() => setExportKind('poster')}
              className={cn(
                'h-9 rounded-md text-[13px] font-medium flex items-center justify-center gap-1.5 transition-colors cursor-pointer',
                exportKind === 'poster'
                  ? 'bg-card text-foreground shadow-sm border border-border/80'
                  : 'text-muted-foreground hover:text-foreground border border-transparent'
              )}
            >
              <ImageDown className="h-4 w-4" />
              <span>Summary card</span>
            </button>
          </div>

          {/* Where are you sharing? */}
          <div className="space-y-2">
            <div className="text-[11px] font-medium uppercase tracking-[0.06em] text-muted-foreground">
              Format
            </div>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: '9:16', label: 'Story / Reel', sub: '9:16' },
                  { id: '1:1', label: 'Post', sub: '1:1' },
                  { id: '16:9', label: 'Wide', sub: '16:9' },
                ] as { id: AspectRatio; label: string; sub: string }[]
              ).map((ar) => {
                const active = settings.aspect === ar.id;
                return (
                  <button
                    key={ar.id}
                    type="button"
                    onClick={() => updateSettings({ aspect: ar.id }, true)}
                    className={cn(
                      'py-2.5 px-2 rounded-lg border text-center transition-colors cursor-pointer',
                      active
                        ? 'bg-card border-foreground text-foreground'
                        : 'bg-card/50 border-border text-muted-foreground hover:text-foreground hover:border-foreground/25'
                    )}
                  >
                    <div className="text-[12px] font-medium">{ar.label}</div>
                    <div className="text-[11px] font-mono opacity-75 mt-0.5">{ar.sub}</div>
                  </button>
                );
              })}
            </div>
          </div>

          {exportKind === 'video' ? (
            <>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label
                    htmlFor="expQuality"
                    className="block text-[11px] text-muted-foreground mb-1.5"
                  >
                    Sharpness
                  </label>
                  <Select
                    id="expQuality"
                    value={settings.quality}
                    onChange={(e) =>
                      updateSettings({
                        quality: e.target.value as ExportQuality,
                      })
                    }
                  >
                    <option value="720-24" className="bg-card text-foreground">
                      Standard (Fast)
                    </option>
                    <option value="720-30" className="bg-card text-foreground">
                      HD Smooth
                    </option>
                    <option value="1080-30" className="bg-card text-foreground">
                      Full HD (Best)
                    </option>
                    <option value="1080-60" className="bg-card text-foreground">
                      Full HD Ultra
                    </option>
                  </Select>
                </div>
                <div>
                  <label
                    htmlFor="expDuration"
                    className="block text-[11px] text-muted-foreground mb-1.5"
                  >
                    Length
                  </label>
                  <Select
                    id="expDuration"
                    value={settings.durationSetting}
                    onChange={(e) =>
                      updateSettings({ durationSetting: e.target.value })
                    }
                  >
                    <option value="auto" className="bg-card text-foreground">
                      Auto · {autoDuration}s
                    </option>
                    <option value="20" className="bg-card text-foreground">
                      20 seconds
                    </option>
                    <option value="28" className="bg-card text-foreground">
                      28 seconds
                    </option>
                    <option value="40" className="bg-card text-foreground">
                      40 seconds
                    </option>
                    <option value="60" className="bg-card text-foreground">
                      1 minute
                    </option>
                  </Select>
                </div>
              </div>
            </>
          ) : null}

          {/* Privacy */}
          <div className="rounded-lg border border-border bg-black/[0.02] dark:bg-white/[0.03] p-3.5 space-y-3">
            <div className="flex items-center justify-between gap-3">
              <span className="text-[13px] font-medium text-foreground flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-emerald-500" />
                <span>Limit zoom near home</span>
              </span>
              <Switch
                checked={settings.privacyMask}
                aria-label="Limit zoom near home"
                onCheckedChange={(v) => updateSettings({ privacyMask: v })}
              />
            </div>

            <div className="flex items-center justify-between gap-3">
              <span className="text-[12px] text-muted-foreground">
                Show month only (hide exact dates)
              </span>
              <Switch
                checked={settings.hideDates}
                aria-label="Hide exact dates"
                onCheckedChange={(v) => updateSettings({ hideDates: v })}
                className="scale-[0.85]"
              />
            </div>
          </div>

          {/* More options */}
          <div className="space-y-3">
            <Separator />
            <button
              type="button"
              aria-expanded={advOpen}
              onClick={() => setAdvOpen((v) => !v)}
              className="w-full py-0.5 flex items-center justify-between text-[12px] text-muted-foreground hover:text-foreground cursor-pointer"
            >
              <span>More options</span>
              <ChevronDown
                className={cn(
                  'h-4 w-4 transition-transform',
                  advOpen && 'rotate-180'
                )}
              />
            </button>

            {advOpen ? (
              <div className="space-y-3 pt-1">
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label
                      htmlFor="expUnit"
                      className="block text-[11px] text-muted-foreground mb-1"
                    >
                      Distance units
                    </label>
                    <Select
                      id="expUnit"
                      value={settings.unit}
                      className="h-8 text-[12px]"
                      onChange={(e) =>
                        updateSettings({ unit: e.target.value as DistanceUnit })
                      }
                    >
                      <option value="km" className="bg-card text-foreground">
                        Kilometers (km)
                      </option>
                      <option value="mi" className="bg-card text-foreground">
                        Miles (mi)
                      </option>
                      <option value="auto" className="bg-card text-foreground">
                        Automatic
                      </option>
                    </Select>
                  </div>
                  <div>
                    <label
                      htmlFor="expTz"
                      className="block text-[11px] text-muted-foreground mb-1"
                    >
                      Time zone
                    </label>
                    <Select
                      id="expTz"
                      value={settings.timezone}
                      className="h-8 text-[12px]"
                      onChange={(e) =>
                        updateSettings({ timezone: e.target.value })
                      }
                    >
                      <option value="auto" className="bg-card text-foreground">
                        UTC
                      </option>
                      <option value="Asia/Kolkata" className="bg-card text-foreground">
                        India (IST)
                      </option>
                      <option value="Europe/London" className="bg-card text-foreground">
                        London
                      </option>
                      <option value="America/New_York" className="bg-card text-foreground">
                        New York
                      </option>
                      <option value="Asia/Tokyo" className="bg-card text-foreground">
                        Tokyo
                      </option>
                    </Select>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="expHandle"
                    className="block text-[11px] text-muted-foreground mb-1"
                  >
                    Your name or @handle on video
                  </label>
                  <Input
                    id="expHandle"
                    type="text"
                    value={settings.handle}
                    placeholder="@yourname"
                    maxLength={32}
                    className="h-8 text-[12px]"
                    onChange={(e) =>
                      updateSettings({
                        handle: e.target.value,
                        showHandle: e.target.value.trim().length > 0,
                      })
                    }
                  />
                </div>
              </div>
            ) : null}
          </div>
        </div>
      </Dialog>

      {/* BEST MOMENTS DIALOG */}
      <Dialog
        open={storiesModalOpen}
        onOpenChange={setStoriesModalOpen}
        title="Best moments"
        description="Tap any highlight to preview just that part of your trip."
      >
        <div className="space-y-2">
          {stories.map((st) => (
            <button
              key={st.id}
              type="button"
              onClick={() => previewStory(st)}
              className="w-full p-3.5 rounded-2xl border border-border bg-white/55 dark:bg-white/[0.04] hover:bg-white dark:hover:bg-white/[0.08] text-left flex items-center justify-between gap-3 transition-colors cursor-pointer"
            >
              <div className="min-w-0">
                <div className="text-[13px] font-medium text-foreground truncate">
                  {st.title}
                </div>
                <div className="text-[12px] text-muted-foreground mt-0.5 truncate">
                  {st.sub}
                </div>
              </div>
              <ArrowUpRight className="h-4 w-4 text-muted-foreground flex-shrink-0" />
            </button>
          ))}
        </div>
      </Dialog>

      {/* PICK CITIES / ADD TRIP DIALOG */}
      <Dialog
        open={customTripModalOpen}
        onOpenChange={setCustomTripModalOpen}
        title="Add a trip"
        description="Pick 2 or more cities in the order you visited them."
        maxWidthClass="max-w-lg"
        footer={
          <>
            <span className="text-[12px] text-muted-foreground">
              {selectedStops.length} cities picked
            </span>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCustomTripModalOpen(false)}
              >
                Cancel
              </Button>
              <Button
                size="sm"
                disabled={selectedStops.length < 2}
                onClick={handleCreateCustomTrip}
              >
                Add to video
              </Button>
            </div>
          </>
        }
      >
        <div className="space-y-4">
          <div className="rounded-2xl border border-border bg-black/[0.025] dark:bg-white/[0.04] p-3.5 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[12px] font-medium text-foreground">
                Your stops
              </span>
              {selectedStops.length > 0 ? (
                <button
                  type="button"
                  onClick={() => setSelectedStops([])}
                  className="text-[11px] text-red-600 dark:text-red-300 hover:underline cursor-pointer"
                >
                  Clear all
                </button>
              ) : null}
            </div>
            {selectedStops.length === 0 ? (
              <p className="text-[12px] text-muted-foreground">
                Tap cities below to build your route.
              </p>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {selectedStops.map((c, idx) => (
                  <span
                    key={`${c.name}_${idx}`}
                    className="px-2.5 py-1 rounded-full bg-white dark:bg-zinc-800 border border-border text-[12px] font-medium text-foreground flex items-center gap-1.5 shadow-sm"
                  >
                    <span>
                      {idx + 1}. {c.name}
                    </span>
                    <button
                      type="button"
                      aria-label={`Remove ${c.name}`}
                      onClick={() =>
                        setSelectedStops((prev) =>
                          prev.filter((_, i) => i !== idx)
                        )
                      }
                      className="text-muted-foreground hover:text-foreground cursor-pointer"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-2">
            <div className="relative">
              <Search className="h-3.5 w-3.5 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
              <Input
                type="text"
                value={cityQuery}
                onChange={(e) => setCityQuery(e.target.value)}
                placeholder="Search cities (Paris, Goa, Tokyo, New York...)"
                aria-label="Search cities"
                className="pl-9"
              />
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 max-h-44 overflow-y-auto">
              {matchingCities.map((c) => (
                <button
                  key={`${c.name}_${c.country}`}
                  type="button"
                  onClick={() => setSelectedStops((prev) => [...prev, c])}
                  className="px-3 py-2 rounded-xl border border-border bg-white/55 dark:bg-white/[0.04] hover:bg-white dark:hover:bg-white/[0.1] text-left transition-colors cursor-pointer"
                >
                  <div className="text-[12px] font-medium text-foreground truncate flex items-center justify-between">
                    <span className="truncate">{c.name}</span>
                    <Plus className="h-3 w-3 text-muted-foreground flex-shrink-0" />
                  </div>
                  <div className="text-[11px] text-muted-foreground truncate">
                    {c.country}
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[11px] text-muted-foreground mb-1">
                How did you travel?
              </label>
              <Select
                value={tripMode}
                onChange={(e) => setTripMode(e.target.value as TransportMode)}
              >
                <option value="flight" className="bg-card text-foreground">
                  Plane
                </option>
                <option value="car" className="bg-card text-foreground">
                  Car / Road trip
                </option>
                <option value="train" className="bg-card text-foreground">
                  Train
                </option>
                <option value="bike" className="bg-card text-foreground">
                  Bike
                </option>
              </Select>
            </div>
            <div>
              <label className="block text-[11px] text-muted-foreground mb-1">
                When
              </label>
              <Input
                type="date"
                value={tripDate}
                onChange={(e) => setTripDate(e.target.value)}
              />
            </div>
          </div>

          <Input
            type="text"
            value={tripLabel}
            onChange={(e) => setTripLabel(e.target.value)}
            placeholder="Give it a name (optional)"
            aria-label="Trip name"
          />
        </div>
      </Dialog>

      {/* KEYBOARD TIPS DIALOG */}
      <Dialog
        open={shortcutsModalOpen}
        onOpenChange={setShortcutsModalOpen}
        title="Keyboard tips"
        maxWidthClass="max-w-sm"
      >
        <div className="divide-y divide-border text-[13px]">
          {[
            ['Play or pause', ['Space']],
            ['Skip back / forward', ['←', '→']],
            ['Previous / next trip', ['[', ']']],
            ['Play from start', ['R']],
            ['Save summary image', ['P']],
            ['Full preview', ['F']],
            ['Undo / Redo', ['Ctrl+Z', 'Ctrl+Shift+Z']],
          ].map(([desc, keys]) => (
            <div
              key={String(desc)}
              className="flex justify-between items-center py-2.5"
            >
              <span className="text-foreground">{desc}</span>
              <div className="flex gap-1">
                {(keys as string[]).map((k) => (
                  <kbd
                    key={k}
                    className="px-2 py-0.5 rounded-md bg-black/[0.05] dark:bg-white/[0.08] font-mono text-muted-foreground text-[11px]"
                  >
                    {k}
                  </kbd>
                ))}
              </div>
            </div>
          ))}
        </div>
      </Dialog>

      {/* GOOGLE MAPS HELP GUIDE DIALOG */}
      <Dialog
        open={helpGuideOpen}
        onOpenChange={setHelpGuideOpen}
        title="How to get your Google Maps file"
        description="Takes about 30 seconds on your phone — nothing leaves your device."
        maxWidthClass="max-w-md"
        footer={
          <Button onClick={() => setHelpGuideOpen(false)} className="w-full rounded-full">
            Got it
          </Button>
        }
      >
        <div className="space-y-4 text-[13px]">
          <div className="rounded-2xl border border-border bg-black/[0.025] dark:bg-white/[0.04] p-4 space-y-2.5">
            <div className="font-semibold text-foreground">On Android</div>
            <ol className="list-decimal list-inside space-y-1.5 text-muted-foreground leading-relaxed">
              <li>Open <strong className="text-foreground">Settings → Location → Location services → Timeline</strong></li>
              <li>Tap <strong className="text-foreground">Export Timeline data</strong></li>
              <li>Save the <code className="font-mono text-[12px] text-foreground">Timeline.json</code> file and drop it here</li>
            </ol>
          </div>

          <div className="rounded-2xl border border-border bg-black/[0.025] dark:bg-white/[0.04] p-4 space-y-2.5">
            <div className="font-semibold text-foreground">On iPhone</div>
            <ol className="list-decimal list-inside space-y-1.5 text-muted-foreground leading-relaxed">
              <li>Open <strong className="text-foreground">Google Maps</strong> and tap your profile picture</li>
              <li>Go to <strong className="text-foreground">Your Timeline → ⋯ → Location &amp; privacy settings</strong></li>
              <li>Tap <strong className="text-foreground">Export Timeline data</strong> and upload it here</li>
            </ol>
          </div>

          <p className="text-[12px] text-muted-foreground">
            Don&apos;t have a Google Maps file? You can also upload any <strong className="text-foreground">GPX, KML, GeoJSON, or CSV</strong> file, or just tap <strong className="text-foreground">Pick cities manually</strong>.
          </p>
        </div>
      </Dialog>

      {/* RENDER PROGRESS DIALOG */}
      <Dialog
        open={exportProgress.phase !== 'idle'}
        onOpenChange={(open) => {
          if (!open && exportProgress.phase === 'done') closeExportModal();
        }}
        title={
          exportProgress.phase === 'prewarm'
            ? 'Getting your video ready...'
            : exportProgress.phase === 'recording'
              ? 'Creating your video...'
              : 'Your video is ready!'
        }
        dismissable={exportProgress.phase === 'done'}
      >
        <div className="space-y-4">
          <div className="flex items-center justify-between text-[13px]">
            <span className="text-muted-foreground">{exportProgress.status}</span>
            <span className="font-mono font-semibold text-foreground tabular-nums">
              {exportProgress.percent}%
            </span>
          </div>

          <div className="w-full h-2 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-orange-400 via-rose-400 to-indigo-500 transition-all duration-100"
              style={{ width: `${exportProgress.percent}%` }}
            />
          </div>

          {exportProgress.eta ? (
            <div className="text-[11px] font-mono tabular-nums text-muted-foreground text-right">
              {exportProgress.eta}
            </div>
          ) : null}

          {exportProgress.phase !== 'done' ? (
            <div className="flex justify-end pt-1">
              <Button variant="destructive" size="sm" onClick={cancelVideoExport}>
                Cancel
              </Button>
            </div>
          ) : (
            <div className="space-y-3 pt-2 border-t border-border">
              <div className="flex items-center justify-between text-[13px]">
                <span className="text-emerald-600 dark:text-emerald-400 font-medium">
                  Saved to your downloads
                </span>
                <span className="font-mono text-muted-foreground text-[12px]">
                  {exportProgress.meta}
                </span>
              </div>

              {/* One-tap Caption Copy */}
              <div className="space-y-1.5 bg-black/[0.04] dark:bg-white/[0.05] rounded-xl p-3">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-medium text-foreground">
                    Share caption
                  </span>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={copyCaption}
                    className="h-6 px-2 text-[11px]"
                  >
                    <Copy className="h-3 w-3" />
                    <span>Copy</span>
                  </Button>
                </div>
                <p className="text-[12px] text-muted-foreground leading-relaxed">
                  {settings.title || 'My Travel Recap'} — {analytics.totalTrips}{' '}
                  trips, {fmtDist(analytics.totalKm, settings.unit)} across{' '}
                  {analytics.uniqueCities} cities! ✨ #TravelRecap
                </p>
              </div>

              {exportProgress.isWebm && exportProgress.ffmpegCmd ? (
                <div className="space-y-1.5 bg-black/[0.04] dark:bg-white/[0.05] rounded-xl p-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-medium text-foreground">
                      Optional: convert to MP4
                    </span>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={copyFfmpeg}
                      className="h-6 px-2 text-[11px]"
                    >
                      <Copy className="h-3 w-3" />
                      <span>Copy</span>
                    </Button>
                  </div>
                  <code className="block text-[11px] font-mono text-muted-foreground break-all">
                    {exportProgress.ffmpegCmd}
                  </code>
                </div>
              ) : null}

              <Button onClick={closeExportModal} className="w-full rounded-full">
                Done
              </Button>
            </div>
          )}
        </div>
      </Dialog>
    </>
  );
}
