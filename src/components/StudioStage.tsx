'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Compass,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { useStudio } from '@/context/StudioContext';
import {
  fmtDist,
  fmtTimecode,
  pointToSegmentDist,
  worldToScreen,
} from '@/lib/geo';
import {
  getTargetCamera,
  renderStudioFrame,
  stepCamera,
} from '@/lib/renderer';
import { tileManager } from '@/lib/tileManager';
import { cn } from '@/lib/utils';
import type { Trip } from '@/types/studio';

export default function StudioStage() {
  const {
    settings,
    hasData,
    activeTrips,
    routeDuration,
    finaleDuration,
    posterDuration,
    totalDuration,
    isPlaying,
    playbackSpeed,
    manualCameraActive,
    isFullscreen,
    debugMode,
    canvasRef,
    currentTimeRef,
    camRef,
    isPlayingRef,
    isExportingRef,
    playbackSpeedRef,
    manualCamRef,
    renderDataRef,
    togglePlay,
    restartPlayback,
    seekTo,
    setPlaybackSpeed,
    jumpToTrip,
    jumpTripDelta,
    setManualCamera,
    recenterCamera,
    toggleFullscreen,
  } = useStudio();

  const playheadRef = useRef<HTMLDivElement | null>(null);
  const timeNowRef = useRef<HTMLSpanElement | null>(null);
  const fpsBadgeRef = useRef<HTMLSpanElement | null>(null);
  const zoomBadgeRef = useRef<HTMLSpanElement | null>(null);
  const tileBadgeRef = useRef<HTMLSpanElement | null>(null);
  const timelineRef = useRef<HTMLDivElement | null>(null);

  const [hoveredTrip, setHoveredTrip] = useState<{
    trip: Trip;
    x: number;
    y: number;
  } | null>(null);
  const [scrubTip, setScrubTip] = useState<{
    text: string;
    pct: number;
  } | null>(null);

  const dragRef = useRef<{
    active: boolean;
    moved: boolean;
    startX: number;
    startY: number;
    startWx: number;
    startWy: number;
  }>({
    active: false,
    moved: false,
    startX: 0,
    startY: 0,
    startWx: 0,
    startWy: 0,
  });

  const scrubbingRef = useRef(false);

  useEffect(() => {
    let rafId = 0;
    let lastTs = 0;
    let fpsSmoothed = 60;
    let frameCounter = 0;
    let lastDrawKey = '';

    const tick = (ts: number) => {
      if (!lastTs) lastTs = ts;
      const dt = Math.min(0.1, (ts - lastTs) / 1000);
      lastTs = ts;
      if (dt > 0) fpsSmoothed = fpsSmoothed * 0.9 + (1 / dt) * 0.1;

      const c = canvasRef.current;
      const data = renderDataRef.current;

      if (c && !isExportingRef.current && data.activeTrips.length > 0) {
        if (isPlayingRef.current) {
          currentTimeRef.current += dt * playbackSpeedRef.current;
          if (currentTimeRef.current >= data.totalDuration) {
            currentTimeRef.current = 0;
            camRef.current = {
              ...getTargetCamera(0, data, c.width, c.height),
            };
          }
        }

        if (manualCamRef.current) {
          camRef.current = { ...manualCamRef.current };
        } else {
          const target = getTargetCamera(
            currentTimeRef.current,
            data,
            c.width,
            c.height
          );
          stepCamera(
            camRef.current,
            target,
            dt,
            data.settings,
            Boolean(data.reducedMotion)
          );
        }

        // Skip redundant GPU/CPU redraws when paused and nothing changed (keep animating during 160ms tile fade-in)
        const tilesFading = performance.now() - tileManager.lastLoadedAt < 220;
        const fadeBucket = tilesFading ? Math.floor(performance.now() / 16) : 0;
        const drawKey = `${fadeBucket}|${currentTimeRef.current.toFixed(3)}|${camRef.current.wx.toFixed(5)}|${camRef.current.wy.toFixed(5)}|${camRef.current.zoom.toFixed(3)}|${c.width}x${c.height}|${tileManager.version}|${data.settings.filmStyle}|${data.settings.mapStyle}|${data.settings.hudLayout}|${data.settings.placeNames}|${data.settings.markerType}|${data.settings.markerEmoji}|${data.settings.endPoster}|${data.settings.keepTrail}|${data.settings.corridorOffset}|${data.settings.routeGuide}|${data.settings.seasonTint}|${data.settings.cometTail}|${data.settings.showProgressBar}|${data.settings.vignette}|${data.settings.filmGrain}|${data.settings.lineThickness}|${data.settings.routeGlow}|${data.settings.privacyMask}|${data.settings.hideDates}|${data.settings.title}|${data.settings.handle}|${data.settings.unit}|${data.markerPhotoImg ? 1 : 0}|${Object.keys(data.tripPhotoImgs || {}).length}|${data.activeTrips.length}`;
        if (drawKey !== lastDrawKey) {
          lastDrawKey = drawKey;
          const ctx = c.getContext('2d', { alpha: false });
          if (ctx) {
            renderStudioFrame(
              ctx,
              c.width,
              c.height,
              currentTimeRef.current,
              camRef.current,
              data
            );
          }
        }

        if (playheadRef.current && data.totalDuration > 0) {
          const pct = (currentTimeRef.current / data.totalDuration) * 100;
          playheadRef.current.style.left = `${Math.max(0, Math.min(100, pct))}%`;
        }
        if (timeNowRef.current) {
          timeNowRef.current.textContent = fmtTimecode(
            currentTimeRef.current
          );
        }
        frameCounter++;
        if (debugMode && frameCounter % 6 === 0) {
          if (fpsBadgeRef.current) {
            fpsBadgeRef.current.textContent = `${Math.round(fpsSmoothed)} fps`;
          }
          if (zoomBadgeRef.current) {
            zoomBadgeRef.current.textContent = `z ${camRef.current.zoom.toFixed(1)}`;
          }
          if (tileBadgeRef.current) {
            tileBadgeRef.current.textContent = `tiles: ${tileManager.size}`;
          }
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [
    canvasRef,
    currentTimeRef,
    camRef,
    isPlayingRef,
    isExportingRef,
    playbackSpeedRef,
    manualCamRef,
    renderDataRef,
    debugMode,
  ]);

  useEffect(() => {
    const c = canvasRef.current;
    if (!c) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const maxZ = renderDataRef.current.settings.privacyMask ? 7.6 : 9.0;
      const delta = e.deltaY < 0 ? 0.32 : -0.32;
      const nextZoom = Math.max(
        2.0,
        Math.min(maxZ, camRef.current.zoom + delta)
      );
      setManualCamera({
        wx: camRef.current.wx,
        wy: camRef.current.wy,
        zoom: nextZoom,
      });
    };
    c.addEventListener('wheel', onWheel, { passive: false });
    return () => c.removeEventListener('wheel', onWheel);
  }, [canvasRef, camRef, renderDataRef, setManualCamera]);

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      if (!scrubbingRef.current || !timelineRef.current) return;
      const r = timelineRef.current.getBoundingClientRect();
      const u = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
      seekTo(u * renderDataRef.current.totalDuration);
    };
    const onUp = () => {
      scrubbingRef.current = false;
      dragRef.current.active = false;
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
  }, [seekTo, renderDataRef]);

  const handleCanvasPointerDown = (
    e: React.PointerEvent<HTMLCanvasElement>
  ) => {
    dragRef.current = {
      active: true,
      moved: false,
      startX: e.clientX,
      startY: e.clientY,
      startWx: camRef.current.wx,
      startWy: camRef.current.wy,
    };
  };

  const handleCanvasPointerMove = (
    e: React.PointerEvent<HTMLCanvasElement>
  ) => {
    const c = canvasRef.current;
    if (!c) return;
    const rect = c.getBoundingClientRect();

    if (dragRef.current.active) {
      const dxPx = e.clientX - dragRef.current.startX;
      const dyPx = e.clientY - dragRef.current.startY;
      if (Math.hypot(dxPx, dyPx) > 5) {
        dragRef.current.moved = true;
        const scaleX = c.width / rect.width;
        const scaleY = c.height / rect.height;
        const worldScale = Math.pow(2, camRef.current.zoom) * 256;
        setManualCamera({
          wx: dragRef.current.startWx - (dxPx * scaleX) / worldScale,
          wy: dragRef.current.startWy - (dyPx * scaleY) / worldScale,
          zoom: camRef.current.zoom,
        });
        setHoveredTrip(null);
        return;
      }
    }

    const cx = ((e.clientX - rect.left) / rect.width) * c.width;
    const cy = ((e.clientY - rect.top) / rect.height) * c.height;
    let best: Trip | null = null;
    let bestD = 26;
    for (const tr of activeTrips) {
      for (const ed of tr.edges) {
        const p1 = worldToScreen(
          ed.fromWorld.x,
          ed.fromWorld.y,
          camRef.current,
          c.width,
          c.height
        );
        const p2 = worldToScreen(
          ed.toWorld.x,
          ed.toWorld.y,
          camRef.current,
          c.width,
          c.height
        );
        const d = pointToSegmentDist(cx, cy, p1.x, p1.y, p2.x, p2.y);
        if (d < bestD) {
          bestD = d;
          best = tr;
        }
      }
    }
    setHoveredTrip(best ? { trip: best, x: e.clientX, y: e.clientY } : null);
  };

  const handleCanvasClick = () => {
    if (dragRef.current.moved) return;
    if (hoveredTrip) jumpToTrip(hoveredTrip.trip);
  };

  return (
    <main
      id="top"
      className="order-1 lg:order-2 flex-1 flex flex-col min-w-0 min-h-0 relative overflow-hidden"
    >
      {/* Live Canvas Stage */}
      <div className="flex-1 flex items-center justify-center p-2.5 sm:p-5 pb-1.5 sm:pb-2 min-h-0 relative">
        {debugMode ? (
          <div className="absolute top-3 right-3 z-20 flex items-center gap-1.5 text-[11px] font-mono tabular-nums pointer-events-none">
            <span
              ref={fpsBadgeRef}
              className="px-2 py-0.5 rounded-md glass-surface text-emerald-500"
            >
              60 fps
            </span>
            <span
              ref={zoomBadgeRef}
              className="px-2 py-0.5 rounded-md glass-surface text-foreground"
            >
              z 5.2
            </span>
            <span
              ref={tileBadgeRef}
              className="px-2 py-0.5 rounded-md glass-surface text-muted-foreground"
            >
              tiles: 0
            </span>
          </div>
        ) : null}

        {manualCameraActive && hasData ? (
          <button
            type="button"
            onClick={recenterCamera}
            className="bg-card/90 border border-border shadow-md absolute top-3 left-3 z-20 h-8 px-3 rounded-md text-[12px] font-medium text-foreground flex items-center gap-1.5 hover:border-foreground/25 transition-colors cursor-pointer"
          >
            <Compass className="w-3.5 h-3.5" />
            <span>Follow route</span>
          </button>
        ) : null}

        {hoveredTrip && hasData ? (
          <div
            style={{ left: hoveredTrip.x + 14, top: hoveredTrip.y - 12 }}
            className="bg-card border border-border shadow-lg fixed z-50 pointer-events-none px-2.5 py-1.5 rounded-lg text-[12px]"
          >
            <div className="font-medium text-foreground flex items-center gap-1.5">
              <span
                className="w-2 h-2 rounded-full inline-block"
                style={{ backgroundColor: hoveredTrip.trip.color }}
              />
              {hoveredTrip.trip.label}
            </div>
            <div className="text-[11px] font-mono text-muted-foreground mt-0.5">
              {fmtDist(hoveredTrip.trip.totalKm, settings.unit)}
            </div>
          </div>
        ) : null}

        <div className="stage-canvas-wrap relative z-10 h-full w-full">
          <canvas
            ref={canvasRef}
            width={1080}
            height={1920}
            onPointerDown={handleCanvasPointerDown}
            onPointerMove={handleCanvasPointerMove}
            onPointerLeave={() => setHoveredTrip(null)}
            onClick={handleCanvasClick}
            className={cn(
              'max-h-full max-w-full w-auto h-auto rounded-xl border border-border bg-black shadow-[0_18px_48px_-20px_rgba(15,23,42,0.35)] dark:shadow-[0_24px_60px_-20px_rgba(0,0,0,0.82)] touch-none transition-opacity duration-200',
              hasData
                ? 'cursor-grab active:cursor-grabbing opacity-100'
                : 'opacity-0 pointer-events-none'
            )}
          />
        </div>
      </div>

      {/* Crisp Editorial Playback Deck */}
      {hasData ? (
        <div className="flex-shrink-0 px-3 sm:px-5 pb-2.5 sm:pb-4 pt-1 sm:pt-2 flex justify-center z-20">
          <div className="bg-card/90 backdrop-blur-sm border border-border shadow-[0_8px_24px_-12px_rgba(15,23,42,0.14)] dark:shadow-[0_10px_28px_-12px_rgba(0,0,0,0.65)] w-full max-w-2xl rounded-xl px-3.5 py-2.5 space-y-2">
            <div className="relative">
              {scrubTip ? (
                <div
                  style={{ left: `${scrubTip.pct}%` }}
                  className="bg-card border border-border shadow-md absolute -top-9 -translate-x-1/2 pointer-events-none px-2 py-1 rounded-md text-[11px] font-medium text-foreground whitespace-nowrap z-30"
                >
                  {scrubTip.text}
                </div>
              ) : null}

              <div
                ref={timelineRef}
                role="slider"
                tabIndex={0}
                aria-label="Timeline scrubber"
                aria-valuemin={0}
                aria-valuemax={Math.round(totalDuration)}
                aria-valuenow={Math.round(currentTimeRef.current)}
                onKeyDown={(e) => {
                  if (e.key === 'ArrowLeft') {
                    e.preventDefault();
                    seekTo(currentTimeRef.current - 1);
                  } else if (e.key === 'ArrowRight') {
                    e.preventDefault();
                    seekTo(currentTimeRef.current + 1);
                  }
                }}
                onPointerDown={(e) => {
                  scrubbingRef.current = true;
                  const r = e.currentTarget.getBoundingClientRect();
                  const u = Math.max(
                    0,
                    Math.min(1, (e.clientX - r.left) / r.width)
                  );
                  seekTo(u * totalDuration);
                }}
                onPointerMove={(e) => {
                  const r = e.currentTarget.getBoundingClientRect();
                  const u = Math.max(
                    0,
                    Math.min(1, (e.clientX - r.left) / r.width)
                  );
                  const t = u * totalDuration;
                  const tr = activeTrips.find(
                    (x) => t >= x.tStart && t <= x.tEnd
                  );
                  const label = tr
                    ? `${tr.label} · ${fmtTimecode(t)}`
                    : t >= routeDuration + finaleDuration
                      ? 'Summary Card'
                      : 'Ending';
                  setScrubTip({ text: label, pct: u * 100 });
                }}
                onPointerLeave={() => setScrubTip(null)}
                className="relative h-2.5 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden cursor-pointer select-none touch-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400"
              >
                {activeTrips.map((tr) => (
                  <div
                    key={tr.id}
                    style={{
                      left: `${(tr.tStart / Math.max(0.1, totalDuration)) * 100}%`,
                      width: `${((tr.tEnd - tr.tStart) / Math.max(0.1, totalDuration)) * 100}%`,
                      backgroundColor: tr.color,
                    }}
                    className="absolute top-0 bottom-0 opacity-85 border-r border-white/40 dark:border-black/40"
                  />
                ))}
                <div
                  style={{
                    left: `${(routeDuration / Math.max(0.1, totalDuration)) * 100}%`,
                    width: `${(finaleDuration / Math.max(0.1, totalDuration)) * 100}%`,
                  }}
                  className="absolute top-0 bottom-0 bg-zinc-400/50 dark:bg-zinc-600/70"
                />
                {settings.endPoster && posterDuration > 0 ? (
                  <div
                    style={{
                      left: `${((routeDuration + finaleDuration) / Math.max(0.1, totalDuration)) * 100}%`,
                      width: `${(posterDuration / Math.max(0.1, totalDuration)) * 100}%`,
                    }}
                    className="absolute top-0 bottom-0 bg-zinc-900/70 dark:bg-zinc-100/85"
                  />
                ) : null}

                <div
                  ref={playheadRef}
                  style={{ left: '0%' }}
                  className="absolute top-0 bottom-0 w-0.5 bg-zinc-950 dark:bg-white pointer-events-none"
                />
              </div>
            </div>

            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1">
                <Button
                  size="icon-sm"
                  onClick={togglePlay}
                  aria-label={isPlaying ? 'Pause' : 'Play'}
                  className="h-8 w-8 rounded-md"
                >
                  {isPlaying ? (
                    <Pause className="w-3.5 h-3.5 fill-current" />
                  ) : (
                    <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
                  )}
                </Button>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  onClick={restartPlayback}
                  aria-label="Play from start"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  onClick={() => jumpTripDelta(-1)}
                  aria-label="Previous trip"
                >
                  <ChevronLeft className="w-4 h-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  onClick={() => jumpTripDelta(1)}
                  aria-label="Next trip"
                  className="rounded-full"
                >
                  <ChevronRight className="w-4 h-4" />
                </Button>

                <Separator orientation="vertical" className="h-4 mx-1.5" />

                <span className="text-[12px] font-mono tabular-nums text-foreground">
                  <span ref={timeNowRef}>00:00.0</span>{' '}
                  <span className="text-muted-foreground/60">/</span>{' '}
                  <span className="text-muted-foreground">
                    {fmtTimecode(totalDuration)}
                  </span>
                </span>
              </div>

              <div className="flex items-center gap-1">
                <select
                  value={playbackSpeed}
                  aria-label="Playback speed"
                  onChange={(e) => setPlaybackSpeed(parseFloat(e.target.value))}
                  className="h-8 px-2 rounded-lg bg-transparent hover:bg-black/[0.05] dark:hover:bg-white/[0.07] text-[12px] font-mono text-foreground focus:outline-none cursor-pointer"
                >
                  <option value={0.5} className="bg-card text-foreground">
                    0.5×
                  </option>
                  <option value={1} className="bg-card text-foreground">
                    1×
                  </option>
                  <option value={1.5} className="bg-card text-foreground">
                    1.5×
                  </option>
                  <option value={2} className="bg-card text-foreground">
                    2×
                  </option>
                </select>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  onClick={toggleFullscreen}
                  aria-label={isFullscreen ? 'Show controls' : 'Full preview'}
                  className="rounded-full"
                >
                  {isFullscreen ? (
                    <Minimize2 className="w-3.5 h-3.5" />
                  ) : (
                    <Maximize2 className="w-3.5 h-3.5" />
                  )}
                </Button>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </main>
  );
}
