'use client';

import React, { useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  GripVertical,
  ImagePlus,
  Play,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { Slider } from '@/components/ui/slider';
import { Switch } from '@/components/ui/switch';
import { useStudio } from '@/context/StudioContext';
import { fmtDist } from '@/lib/geo';
import { cn } from '@/lib/utils';
import type { TransportMode } from '@/types/studio';

export default function TripsTab() {
  const {
    settings,
    updateSettings,
    commitUndoSnapshot,
    trips,
    activeTrips,
    currentTimeRef,
    updateTrip,
    soloTrip,
    showAllTrips,
    jumpToTrip,
    moveTripById,
    moveTripStep,
    deleteTrip,
    tripPhotoNames,
    tripPhotoThumbs,
    handleTripPhotoUpload,
    removeTripPhoto,
    setCustomTripModalOpen,
  } = useStudio();

  const [query, setQuery] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [dragId, setDragId] = useState<string | null>(null);
  const [playingTripId, setPlayingTripId] = useState<string | null>(null);

  // Low-frequency sync to highlight whichever trip is currently playing on the map
  useEffect(() => {
    const id = window.setInterval(() => {
      const tNow = currentTimeRef.current;
      const cur = activeTrips.find((tr) => tNow >= tr.tStart && tNow <= tr.tEnd);
      const nextId = cur ? cur.id : null;
      setPlayingTripId((prev) => (prev === nextId ? prev : nextId));
    }, 250);
    return () => window.clearInterval(id);
  }, [activeTrips, currentTimeRef]);

  const q = query.trim().toLowerCase();
  const visibleTrips = trips.filter(
    (t) =>
      !q ||
      t.label.toLowerCase().includes(q) ||
      t.stops.some((s) => s.name.toLowerCase().includes(q))
  );

  const anyHidden = trips.some((t) => !t.enabled);
  const enabledCount = trips.filter((t) => t.enabled).length;

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <div className="relative flex-1 min-w-0">
          <Search className="h-3.5 w-3.5 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <Input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Find a place..."
            aria-label="Find a place"
            className="pl-8 h-9 rounded-lg"
          />
        </div>
        <Button
          variant="outline"
          size="icon"
          onClick={() => setCustomTripModalOpen(true)}
          aria-label="Add a trip"
          title="Add a trip"
          className="h-9 w-9 rounded-lg flex-shrink-0"
        >
          <Plus className="h-4 w-4" />
        </Button>
      </div>

      {/* Subtle Count + Bulk Toggle */}
      {trips.length > 1 ? (
        <div className="flex items-center justify-between px-0.5 text-[11px] text-muted-foreground">
          <span className="font-mono tabular-nums">
            {enabledCount} of {trips.length} visible
          </span>
          {anyHidden ? (
            <button
              type="button"
              onClick={showAllTrips}
              className="font-medium text-foreground hover:underline cursor-pointer"
            >
              Show all
            </button>
          ) : null}
        </div>
      ) : null}

      {visibleTrips.length === 0 ? (
        <div className="rounded-lg border border-dashed border-border bg-card/40 p-6 text-center space-y-1.5">
          <div className="text-[13px] font-medium text-foreground">
            No trips found
          </div>
          <p className="text-[12px] text-muted-foreground">
            Upload your trip history in Journey or tap + to add cities.
          </p>
        </div>
      ) : (
        <div className="rounded-lg border border-border bg-card/65 divide-y divide-border overflow-hidden">
          {visibleTrips.map((t) => {
            const expanded = expandedId === t.id;
            const isNowPlaying = playingTripId === t.id && t.enabled;
            const fullIdx = trips.findIndex((x) => x.id === t.id);

            return (
              <div
                key={t.id}
                draggable
                onDragStart={() => setDragId(t.id)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => {
                  if (dragId && dragId !== t.id) {
                    moveTripById(dragId, t.id);
                  }
                  setDragId(null);
                }}
                onDragEnd={() => setDragId(null)}
                className={cn(
                  'transition-colors relative border-l-2',
                  isNowPlaying ? 'border-l-foreground' : 'border-l-transparent',
                  expanded && 'bg-card',
                  !t.enabled && 'opacity-50',
                  dragId === t.id && 'ring-1 ring-inset ring-foreground/40'
                )}
              >
                {/* Clean, Uncluttered Row: click name to edit, play icon to jump */}
                <div className="group flex items-center gap-2 px-2.5 py-2.5 hover:bg-black/[0.025] dark:hover:bg-white/[0.04] transition-colors">
                  <GripVertical className="hidden sm:block h-3.5 w-3.5 text-muted-foreground/40 opacity-0 group-hover:opacity-100 cursor-grab flex-shrink-0 -ml-1 transition-opacity" />

                  <input
                    type="color"
                    value={t.color}
                    aria-label={`Color for ${t.label}`}
                    onPointerDown={commitUndoSnapshot}
                    onChange={(e) =>
                      updateTrip(t.id, { color: e.target.value })
                    }
                    className="swatch-input h-3.5 w-3.5 rounded-full flex-shrink-0"
                  />

                  <button
                    type="button"
                    onClick={() => setExpandedId(expanded ? null : t.id)}
                    aria-expanded={expanded}
                    className="flex-1 min-w-0 text-left cursor-pointer"
                  >
                    <div className="text-[13px] font-medium text-foreground truncate">
                      {t.label}
                    </div>
                  </button>

                  <span className="text-[11px] font-mono tabular-nums text-muted-foreground flex-shrink-0">
                    {fmtDist(t.totalKm, settings.unit)}
                  </span>

                  <button
                    type="button"
                    disabled={!t.enabled}
                    onClick={() => jumpToTrip(t)}
                    title="Jump to this trip"
                    aria-label={`Play ${t.label}`}
                    className="h-7 w-7 rounded-md text-muted-foreground hover:text-foreground hover:bg-black/[0.05] dark:hover:bg-white/[0.08] disabled:opacity-30 flex items-center justify-center flex-shrink-0 cursor-pointer transition-colors"
                  >
                    <Play className="h-3 w-3 fill-current" />
                  </button>

                  <Switch
                    checked={t.enabled}
                    aria-label={`Show ${t.label}`}
                    onCheckedChange={(v) =>
                      updateTrip(t.id, { enabled: v }, true)
                    }
                    className="scale-[0.8]"
                  />
                </div>

                {expanded ? (
                  <div className="px-3.5 pb-3.5 pt-2.5 border-t border-border space-y-3 bg-black/[0.02] dark:bg-black/20">
                    <Input
                      type="text"
                      value={t.label}
                      aria-label="Trip name"
                      onFocus={commitUndoSnapshot}
                      onChange={(e) =>
                        updateTrip(t.id, { label: e.target.value })
                      }
                      className="h-8 text-[12px] rounded-md"
                    />

                    {/* Memory Photo Pin with Thumbnail */}
                    <div className="flex items-center gap-2">
                      <label className="flex-1 flex h-9 items-center gap-2 rounded-md border border-dashed border-border bg-card/60 hover:bg-card px-2.5 text-[12px] font-medium text-foreground cursor-pointer transition-colors min-w-0">
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) handleTripPhotoUpload(t.id, f);
                            e.target.value = '';
                          }}
                        />
                        {tripPhotoThumbs[t.id] ? (
                          <img
                            src={tripPhotoThumbs[t.id]}
                            alt=""
                            className="h-6 w-6 rounded object-cover flex-shrink-0 border border-border"
                          />
                        ) : (
                          <ImagePlus className="h-3.5 w-3.5 text-muted-foreground flex-shrink-0" />
                        )}
                        <span className="truncate">
                          {tripPhotoNames[t.id] || 'Add memory photo'}
                        </span>
                      </label>
                      {tripPhotoNames[t.id] ? (
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          aria-label="Remove memory photo"
                          onClick={() => removeTripPhoto(t.id)}
                        >
                          <X className="h-3.5 w-3.5" />
                        </Button>
                      ) : null}
                    </div>

                    <div className="flex items-center gap-2.5">
                      <Select
                        value={t.mode}
                        aria-label="How you traveled"
                        wrapperClassName="w-24 flex-shrink-0"
                        className="h-8 text-[12px] rounded-md"
                        onChange={(e) =>
                          updateTrip(
                            t.id,
                            { mode: e.target.value as TransportMode },
                            true
                          )
                        }
                      >
                        <option value="car" className="bg-card text-foreground">
                          Car
                        </option>
                        <option value="train" className="bg-card text-foreground">
                          Train
                        </option>
                        <option value="flight" className="bg-card text-foreground">
                          Plane
                        </option>
                        <option value="bike" className="bg-card text-foreground">
                          Bike
                        </option>
                      </Select>

                      <div className="flex-1 flex items-center gap-2 min-w-0">
                        <span
                          className="text-[11px] text-muted-foreground whitespace-nowrap"
                          title="Relative time this trip stays on screen"
                        >
                          Pacing
                        </span>
                        <Slider
                          min={0.5}
                          max={2}
                          step={0.25}
                          value={t.weight}
                          onPointerDown={commitUndoSnapshot}
                          onValueChange={(v) => updateTrip(t.id, { weight: v })}
                        />
                        <span className="text-[11px] font-mono tabular-nums text-foreground w-7 text-right">
                          {t.weight}×
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => soloTrip(t.id)}
                          className="h-7 px-2.5 text-[11px] rounded-md"
                        >
                          Solo
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          disabled={fullIdx <= 0}
                          onClick={() => moveTripStep(t.id, -1)}
                          aria-label="Move up"
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          disabled={fullIdx >= trips.length - 1}
                          onClick={() => moveTripStep(t.id, 1)}
                          aria-label="Move down"
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </Button>
                      </div>

                      <Button
                        variant="destructive"
                        size="sm"
                        onClick={() => {
                          setExpandedId(null);
                          deleteTrip(t.id);
                        }}
                        className="h-7 px-2.5 text-[11px] rounded-md"
                      >
                        <Trash2 className="h-3 w-3" />
                        <span>Remove</span>
                      </Button>
                    </div>
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      )}

      {trips.length > 0 ? (
        <div className="space-y-3 pt-1">
          <Separator />
          <div className="space-y-2">
            <div className="flex justify-between text-[12px]">
              <span className="text-muted-foreground">
                Hide short trips under
              </span>
              <span className="font-mono tabular-nums text-foreground">
                {fmtDist(settings.minTripDistKm, settings.unit)}
              </span>
            </div>
            <Slider
              min={20}
              max={250}
              step={10}
              value={settings.minTripDistKm}
              onPointerDown={commitUndoSnapshot}
              onValueChange={(v) => updateSettings({ minTripDistKm: v })}
            />
          </div>
        </div>
      ) : null}
    </div>
  );
}
