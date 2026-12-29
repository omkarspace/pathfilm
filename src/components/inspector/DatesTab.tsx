'use client';

import React, { useState } from 'react';
import { ChevronDown, HelpCircle, Upload } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { useStudio } from '@/context/StudioContext';
import { SAMPLE_DATASETS } from '@/lib/datasets';
import { fmtDist } from '@/lib/geo';
import { cn } from '@/lib/utils';
import type { SampleDatasetId, TransportMode } from '@/types/studio';

const MODE_LABELS: Record<TransportMode, string> = {
  flight: 'Plane',
  car: 'Car',
  train: 'Train',
  bike: 'Bike',
};

export default function DatesTab() {
  const {
    settings,
    hasData,
    datasetId,
    selectSampleDataset,
    handleUploadFile,
    datePresets,
    activeDatePresetId,
    selectDatePreset,
    customStart,
    customEnd,
    setCustomDateRange,
    activeTrips,
    stories,
    previewStory,
    setStoriesModalOpen,
    analytics,
    jumpToTrip,
    setHelpGuideOpen,
  } = useStudio();

  const [showCustomDates, setShowCustomDates] = useState(false);
  const [breakdownOpen, setBreakdownOpen] = useState(false);

  const maxMonthKm = Math.max(1, ...analytics.byMonth.map((m) => m.km));

  return (
    <div className="space-y-6">
      {/* Compact Source Switcher */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <h2 className="text-[11px] font-medium uppercase tracking-[0.06em] text-muted-foreground">
            Source
          </h2>
          <button
            type="button"
            onClick={() => setHelpGuideOpen(true)}
            className="inline-flex items-center gap-1 text-[11px] text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
          >
            <HelpCircle className="h-3 w-3" />
            <span>Export guide</span>
          </button>
        </div>

        <div className="flex items-center gap-2">
          <Select
            aria-label="Choose a trip collection"
            wrapperClassName="flex-1 min-w-0"
            className="h-9 rounded-lg text-[13px]"
            value={datasetId && datasetId !== 'uploaded' ? datasetId : ''}
            onChange={(e) => {
              if (e.target.value) {
                selectSampleDataset(e.target.value as SampleDatasetId);
              }
            }}
          >
            <option value="" className="bg-card text-foreground">
              {datasetId === 'uploaded'
                ? 'Uploaded file'
                : 'Sample trips...'}
            </option>
            {Object.entries(SAMPLE_DATASETS).map(([key, ds]) => (
              <option key={key} value={key} className="bg-card text-foreground">
                {ds.label}
              </option>
            ))}
          </Select>

          <label className="inline-flex h-9 px-3 rounded-lg border border-border bg-card hover:bg-black/[0.04] dark:hover:bg-white/[0.06] items-center gap-1.5 text-[12px] font-medium text-foreground cursor-pointer transition-colors flex-shrink-0">
            <input
              type="file"
              accept=".json,.gpx,.geojson,.kml,.csv,application/json,application/gpx+xml"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) handleUploadFile(f);
                e.target.value = '';
              }}
            />
            <Upload className="h-3.5 w-3.5" />
            <span>Replace</span>
          </label>
        </div>
      </div>

      {/* Timeframe Presets */}
      {hasData && datePresets.length > 0 ? (
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h2 className="text-[11px] font-medium uppercase tracking-[0.06em] text-muted-foreground">
              Timeframe
            </h2>
            <button
              type="button"
              onClick={() => setShowCustomDates((v) => !v)}
              className="text-[11px] font-medium text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
            >
              {showCustomDates ? 'Close' : 'Custom range'}
            </button>
          </div>

          {showCustomDates ? (
            <div className="grid grid-cols-2 gap-2 p-2.5 rounded-lg bg-black/[0.03] dark:bg-white/[0.04] border border-border">
              <div>
                <label className="block text-[11px] text-muted-foreground mb-1">
                  From
                </label>
                <Input
                  type="date"
                  value={customStart}
                  onChange={(e) => setCustomDateRange(e.target.value, customEnd)}
                  className="h-8 px-2 text-[12px] rounded-md"
                />
              </div>
              <div>
                <label className="block text-[11px] text-muted-foreground mb-1">
                  To
                </label>
                <Input
                  type="date"
                  value={customEnd}
                  onChange={(e) => setCustomDateRange(customStart, e.target.value)}
                  className="h-8 px-2 text-[12px] rounded-md"
                />
              </div>
            </div>
          ) : null}

          <div className="grid grid-cols-2 gap-1.5">
            {datePresets.map((p) => {
              const active = activeDatePresetId === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => selectDatePreset(p.id)}
                  className={cn(
                    'px-3 py-2.5 rounded-lg border text-left transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                    active
                      ? 'bg-card border-foreground text-foreground'
                      : 'bg-card/55 border-border hover:bg-card hover:border-foreground/25 text-foreground'
                  )}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[12px] font-medium truncate">
                      {p.label}
                    </span>
                    <span className="text-[11px] font-mono tabular-nums text-muted-foreground flex-shrink-0">
                      {fmtDist(p.km, settings.unit)}
                    </span>
                  </div>
                  <div className="text-[11px] text-muted-foreground mt-0.5 truncate">
                    {p.range}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      ) : null}

      {/* Inline Key Stats Strip */}
      {hasData && activeTrips.length > 0 ? (
        <div className="grid grid-cols-2 border border-border rounded-lg divide-x divide-border bg-card/65">
          <div className="px-3 py-2.5">
            <div className="text-[11px] text-muted-foreground">Cities</div>
            <div className="text-[17px] font-semibold font-mono tabular-nums text-foreground mt-0.5 leading-none">
              {analytics.uniqueCities}
            </div>
          </div>
          <div className="px-3 py-2.5">
            <div className="text-[11px] text-muted-foreground">Days away</div>
            <div className="text-[17px] font-semibold font-mono tabular-nums text-foreground mt-0.5 leading-none">
              {analytics.travelDays}
            </div>
          </div>
        </div>
      ) : null}

      {/* Best Moments */}
      {hasData && stories.length > 0 ? (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <h2 className="text-[11px] font-medium uppercase tracking-[0.06em] text-muted-foreground">
              Highlights
            </h2>
            <button
              type="button"
              onClick={() => setStoriesModalOpen(true)}
              className="text-[11px] font-medium text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
            >
              See all
            </button>
          </div>
          <div className="rounded-lg border border-border bg-card/65 divide-y divide-border overflow-hidden">
            {stories.slice(0, 3).map((st) => (
              <button
                key={st.id}
                type="button"
                onClick={() => previewStory(st)}
                className="w-full px-3 py-2.5 hover:bg-black/[0.03] dark:hover:bg-white/[0.05] text-left flex items-center justify-between gap-2 transition-colors cursor-pointer"
              >
                <div className="min-w-0">
                  <div className="text-[13px] font-medium text-foreground truncate">
                    {st.title}
                  </div>
                  <div className="text-[11px] text-muted-foreground truncate mt-0.5">
                    {st.sub}
                  </div>
                </div>
                <span className="text-[10px] font-mono uppercase tracking-[0.04em] px-1.5 py-0.5 rounded border border-border text-muted-foreground flex-shrink-0">
                  {st.badge}
                </span>
              </button>
            ))}
          </div>
        </div>
      ) : null}

      {/* Expandable Mode & Monthly Breakdown */}
      {hasData && activeTrips.length > 0 ? (
        <div className="space-y-3">
          <Separator />
          <button
            type="button"
            aria-expanded={breakdownOpen}
            onClick={() => setBreakdownOpen((v) => !v)}
            className="w-full py-1 flex items-center justify-between text-left cursor-pointer group"
          >
            <span className="text-[11px] font-medium uppercase tracking-[0.06em] text-muted-foreground group-hover:text-foreground transition-colors">
              Breakdown
            </span>
            <ChevronDown
              className={cn(
                'h-4 w-4 text-muted-foreground transition-transform duration-150',
                breakdownOpen && 'rotate-180'
              )}
            />
          </button>

          {breakdownOpen ? (
            <div className="space-y-4 pt-1">
              {analytics.longestTrip ? (
                <button
                  type="button"
                  onClick={() => {
                    if (analytics.longestTrip) jumpToTrip(analytics.longestTrip);
                  }}
                  className="w-full rounded-lg border border-border bg-card/70 hover:bg-card p-3 text-left transition-colors cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] text-muted-foreground">
                      Longest leg
                    </span>
                    <span className="text-[11px] font-mono tabular-nums text-foreground">
                      {fmtDist(analytics.longestTrip.totalKm, settings.unit)}
                    </span>
                  </div>
                  <div className="text-[13px] font-medium text-foreground truncate mt-1">
                    {analytics.longestTrip.label}
                  </div>
                </button>
              ) : null}

              <div className="space-y-2.5">
                {(Object.keys(MODE_LABELS) as TransportMode[]).map((mode) => {
                  const stat = analytics.byMode[mode];
                  if (stat.count === 0) return null;
                  const pct =
                    analytics.totalKm > 0
                      ? Math.round((stat.km / analytics.totalKm) * 100)
                      : 0;
                  return (
                    <div key={mode} className="space-y-1">
                      <div className="flex justify-between text-[12px]">
                        <span className="text-foreground">
                          {MODE_LABELS[mode]}
                        </span>
                        <span className="font-mono tabular-nums text-muted-foreground">
                          {fmtDist(stat.km, settings.unit)} · {pct}%
                        </span>
                      </div>
                      <div className="h-1.5 rounded-full bg-black/[0.08] dark:bg-white/10 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-foreground transition-all duration-300"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              {analytics.byMonth.length > 1 ? (
                <div className="space-y-2">
                  <div className="text-[11px] text-muted-foreground">
                    By month (click to filter)
                  </div>
                  <div className="flex items-end gap-1.5 h-20 pt-1">
                    {analytics.byMonth.map((m) => {
                      const hPct = Math.max(
                        14,
                        Math.round((m.km / maxMonthKm) * 100)
                      );
                      return (
                        <button
                          key={m.key}
                          type="button"
                          title={`${m.label}: ${fmtDist(m.km, settings.unit)}`}
                          onClick={() => {
                            const s = new Date(m.start).toISOString().slice(0, 10);
                            const e = new Date(m.end).toISOString().slice(0, 10);
                            setCustomDateRange(s, e);
                          }}
                          className="flex-1 h-full flex flex-col justify-end items-center gap-1 group cursor-pointer"
                        >
                          <div
                            style={{ height: `${hPct}%` }}
                            className="w-full rounded-t bg-foreground/75 group-hover:bg-foreground transition-colors"
                          />
                          <span className="text-[10px] font-mono text-muted-foreground truncate max-w-full">
                            {m.label.split(' ')[0]}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : null}

              <Button
                variant="outline"
                size="sm"
                onClick={() => selectDatePreset('full')}
                className="w-full h-8 text-[12px] rounded-lg"
              >
                Reset to full date range
              </Button>
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
