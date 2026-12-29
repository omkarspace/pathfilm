'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  ArrowUpRight,
  FolderOpen,
  MapPinPlus,
  Menu,
  Moon,
  Sun,
  Upload,
  X,
} from 'lucide-react';
import PathfilmLogo from '@/components/PathfilmLogo';
import { Button } from '@/components/ui/button';
import { useStudio } from '@/context/StudioContext';
import { FAQ_ITEMS, GITHUB_URL } from '@/lib/site';
import type { SampleDatasetId } from '@/types/studio';

const SAMPLE_LIST: {
  id: SampleDatasetId;
  label: string;
  meta: string;
  dot: string;
}[] = [
  { id: 'south_india', label: 'South India', meta: '1,790 km', dot: '#f97316' },
  { id: 'europe_tour', label: 'Europe', meta: 'Rail + Air', dot: '#38bdf8' },
  { id: 'japan_asia', label: 'Japan', meta: 'Tokyo · Kyoto', dot: '#ec4899' },
  { id: 'west_north', label: 'North India', meta: 'Heritage loop', dot: '#10b981' },
];

// Normalized route waypoints for the lightweight live landing preview
const PREVIEW_STOPS: { x: number; y: number; name: string; km: number }[] = [
  { x: 0.22, y: 0.64, name: 'Kochi', km: 0 },
  { x: 0.36, y: 0.52, name: 'Munnar', km: 128 },
  { x: 0.56, y: 0.46, name: 'Mysuru', km: 412 },
  { x: 0.68, y: 0.31, name: 'Bengaluru', km: 558 },
  { x: 0.42, y: 0.23, name: 'Goa', km: 1120 },
  { x: 0.74, y: 0.16, name: 'Hyderabad', km: 1790 },
];

function LiveRoutePreview({ isDark }: { isDark: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const { reducedMotion } = useStudio();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = 360;
    const h = 640;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const drawFrame = (rawProgress: number) => {
      const progress = Math.max(0, Math.min(1, Number.isFinite(rawProgress) ? rawProgress : 0));
      // Cartographic backdrop matched to active theme
      const bg = ctx.createLinearGradient(0, 0, w, h);
      if (isDark) {
        bg.addColorStop(0, '#0d121a');
        bg.addColorStop(0.5, '#121926');
        bg.addColorStop(1, '#090c12');
      } else {
        bg.addColorStop(0, '#f4f2ed');
        bg.addColorStop(0.5, '#eaeef3');
        bg.addColorStop(1, '#e1e6ee');
      }
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // Subtle latitude / longitude grid
      ctx.strokeStyle = isDark
        ? 'rgba(255,255,255,0.04)'
        : 'rgba(20,20,28,0.05)';
      ctx.lineWidth = 1;
      for (let gx = 45; gx < w; gx += 45) {
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, h);
        ctx.stroke();
      }
      for (let gy = 56; gy < h; gy += 56) {
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.lineTo(w, gy);
        ctx.stroke();
      }

      // Faint topographic rings
      ctx.strokeStyle = isDark
        ? 'rgba(148,163,184,0.065)'
        : 'rgba(71,85,105,0.075)';
      ctx.lineWidth = 1.1;
      const contours = [
        { cx: w * 0.36, cy: h * 0.44, rx: 124, ry: 82 },
        { cx: w * 0.36, cy: h * 0.44, rx: 82, ry: 52 },
        { cx: w * 0.68, cy: h * 0.25, rx: 94, ry: 66 },
        { cx: w * 0.68, cy: h * 0.25, rx: 56, ry: 38 },
      ];
      for (const c of contours) {
        ctx.beginPath();
        ctx.ellipse(c.cx, c.cy, c.rx, c.ry, -0.35, 0, Math.PI * 2);
        ctx.stroke();
      }

      const scaled = PREVIEW_STOPS.map((p) => ({ x: p.x * w, y: p.y * h }));
      const totalSegs = scaled.length - 1;
      const exactIdx = progress * totalSegs;
      const fullIdx = Math.max(0, Math.min(totalSegs, Math.floor(exactIdx)));
      const frac = Math.max(0, Math.min(1, exactIdx - fullIdx));

      // Subtle planned base path
      ctx.beginPath();
      scaled.forEach((p, idx) => {
        if (idx === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      });
      ctx.strokeStyle = isDark
        ? 'rgba(255,255,255,0.12)'
        : 'rgba(17,24,39,0.11)';
      ctx.lineWidth = 2;
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.stroke();

      // Active polyline following exact route waypoints
      const head =
        fullIdx >= totalSegs
          ? scaled[totalSegs]
          : {
              x: scaled[fullIdx].x + (scaled[fullIdx + 1].x - scaled[fullIdx].x) * frac,
              y: scaled[fullIdx].y + (scaled[fullIdx + 1].y - scaled[fullIdx].y) * frac,
            };

      const traceActive = () => {
        ctx.beginPath();
        ctx.moveTo(scaled[0].x, scaled[0].y);
        for (let i = 1; i <= Math.min(fullIdx, totalSegs); i++) {
          ctx.lineTo(scaled[i].x, scaled[i].y);
        }
        if (fullIdx < totalSegs) ctx.lineTo(head.x, head.y);
      };

      const lineGrad = ctx.createLinearGradient(0, h * 0.65, w, h * 0.14);
      lineGrad.addColorStop(0, '#f97316');
      lineGrad.addColorStop(0.55, '#ec4899');
      lineGrad.addColorStop(1, '#38bdf8');

      // Subtle dark casing + solid core
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = isDark
        ? 'rgba(0,0,0,0.48)'
        : 'rgba(255,255,255,0.72)';
      ctx.lineWidth = 6;
      traceActive();
      ctx.stroke();

      ctx.strokeStyle = lineGrad;
      ctx.lineWidth = 3.2;
      traceActive();
      ctx.stroke();

      // Stops with feathered glow halos
      PREVIEW_STOPS.forEach((stop, idx) => {
        const threshold = idx / totalSegs;
        const reached = progress >= threshold - 0.01;
        const sx = stop.x * w;
        const sy = stop.y * h;

        if (reached) {
          const rg = ctx.createRadialGradient(sx, sy, 1, sx, sy, 14);
          rg.addColorStop(0, 'rgba(249,115,22,0.42)');
          rg.addColorStop(1, 'rgba(249,115,22,0)');
          ctx.fillStyle = rg;
          ctx.beginPath();
          ctx.arc(sx, sy, 14, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.beginPath();
        ctx.arc(sx, sy, reached ? 3.8 : 2.6, 0, Math.PI * 2);
        ctx.fillStyle = reached
          ? '#f97316'
          : isDark
            ? 'rgba(255,255,255,0.28)'
            : 'rgba(17,24,39,0.24)';
        ctx.fill();

        if (reached) {
          ctx.strokeStyle = isDark ? '#0d121a' : '#ffffff';
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }

        const isLeft = idx % 2 === 0;
        ctx.font = reached
          ? '600 11px Inter, system-ui, sans-serif'
          : '500 10.5px Inter, system-ui, sans-serif';
        ctx.fillStyle = reached
          ? isDark
            ? '#f8fafc'
            : '#111827'
          : isDark
            ? 'rgba(248,250,252,0.42)'
            : 'rgba(17,24,39,0.42)';
        ctx.textAlign = isLeft ? 'left' : 'right';
        ctx.fillText(stop.name, sx + (isLeft ? 10 : -10), sy + 4);
      });

      // Active moving dot
      ctx.beginPath();
      ctx.arc(head.x, head.y, 9, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(249,115,22,0.24)';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(head.x, head.y, 4.8, 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.lineWidth = 2.2;
      ctx.strokeStyle = '#f97316';
      ctx.stroke();

      // Strava-inspired borderless bottom poster scrim (matches real ending card!)
      const scrimTop = h * 0.54;
      const scrim = ctx.createLinearGradient(0, scrimTop, 0, h);
      if (isDark) {
        scrim.addColorStop(0, 'rgba(9,12,18,0)');
        scrim.addColorStop(0.5, 'rgba(9,12,18,0.72)');
        scrim.addColorStop(1, 'rgba(9,12,18,0.96)');
      } else {
        scrim.addColorStop(0, 'rgba(244,242,237,0)');
        scrim.addColorStop(0.5, 'rgba(244,242,237,0.72)');
        scrim.addColorStop(1, 'rgba(244,242,237,0.96)');
      }
      ctx.fillStyle = scrim;
      ctx.fillRect(0, scrimTop, w, h - scrimTop);

      const ink = isDark ? '#ffffff' : '#111827';
      const inkMuted = isDark
        ? 'rgba(255,255,255,0.58)'
        : 'rgba(17,24,39,0.56)';
      const rule = isDark ? 'rgba(255,255,255,0.16)' : 'rgba(17,24,39,0.16)';
      const padX = 24;

      // Multi-color signature bar
      const segColors = ['#f97316', '#ec4899', '#38bdf8'];
      segColors.forEach((c, idx) => {
        ctx.fillStyle = c;
        ctx.fillRect(padX + idx * 24, h - 166, 22, 3);
      });

      ctx.textAlign = 'left';
      ctx.font = '600 10px "JetBrains Mono", ui-monospace, monospace';
      ctx.fillStyle = isDark ? '#fb923c' : '#ea580c';
      ctx.fillText('SAMPLE REEL · 9:16', padX, h - 148);

      ctx.font = '700 24px Inter, system-ui, sans-serif';
      ctx.fillStyle = ink;
      ctx.fillText('South India', padX, h - 119);

      ctx.fillStyle = rule;
      ctx.fillRect(padX, h - 104, w - padX * 2, 1);

      const maxKm = PREVIEW_STOPS[PREVIEW_STOPS.length - 1].km;
      const currentKm = Math.round(progress * maxKm);
      const stopsHit = Math.max(1, Math.min(PREVIEW_STOPS.length, Math.floor(exactIdx) + 1));

      ctx.font = '800 30px Inter, system-ui, sans-serif';
      ctx.fillStyle = ink;
      ctx.fillText(currentKm.toLocaleString(), padX, h - 64);
      const numW = ctx.measureText(currentKm.toLocaleString()).width;
      ctx.font = '600 12px "JetBrains Mono", ui-monospace, monospace';
      ctx.fillStyle = inkMuted;
      ctx.fillText('KM', padX + numW + 5, h - 64);

      ctx.font = '700 24px Inter, system-ui, sans-serif';
      ctx.fillStyle = ink;
      ctx.fillText(`${stopsHit}`, padX + 184, h - 64);

      ctx.font = '600 9.5px "JetBrains Mono", ui-monospace, monospace';
      ctx.fillStyle = inkMuted;
      ctx.fillText('DISTANCE', padX, h - 46);
      ctx.fillText('STOPS', padX + 184, h - 46);

      // Subtle bottom progress line
      ctx.fillStyle = rule;
      ctx.fillRect(padX, h - 26, w - padX * 2, 2);
      ctx.fillStyle = '#f97316';
      ctx.fillRect(padX, h - 26, Math.max(4, (w - padX * 2) * progress), 2);
    };

    if (reducedMotion) {
      drawFrame(0.86);
      return;
    }

    let raf = 0;
    let start: number | null = null;
    const cycleMs = 7400;

    // Render an immediate crisp frame before first rAF tick
    drawFrame(0.32);

    const tick = (now: number) => {
      if (start === null) start = now;
      const elapsed = Math.max(0, now - start) % cycleMs;
      const raw = Math.max(0, Math.min(1, elapsed / (cycleMs * 0.78)));
      const eased = 1 - Math.pow(1 - raw, 2.0);
      drawFrame(eased);
      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [isDark, reducedMotion]);

  return (
    <div className="relative w-full max-w-[300px] sm:max-w-[320px] lg:max-w-[340px] aspect-[9/16] rounded-2xl overflow-hidden border border-border bg-card shadow-[0_24px_56px_-24px_rgba(15,23,42,0.28)] dark:shadow-[0_28px_68px_-20px_rgba(0,0,0,0.85)]">
      <canvas
        ref={canvasRef}
        aria-label="Animated preview of a travel route recap video"
        className="w-full h-full block"
      />
    </div>
  );
}

export default function LandingPage() {
  const {
    handleUploadFile,
    selectSampleDataset,
    loadProjectJson,
    setCustomTripModalOpen,
    setHelpGuideOpen,
  } = useStudio();

  const [dragOver, setDragOver] = useState(false);
  const [isDark, setIsDark] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setIsDark(document.documentElement.classList.contains('dark'));
  }, []);

  const toggleTheme = () => {
    const nextDark = !isDark;
    setIsDark(nextDark);
    document.documentElement.classList.toggle('dark', nextDark);
    document.documentElement.classList.toggle('light', !nextDark);
    try {
      localStorage.setItem('travel_recap_theme', nextDark ? 'dark' : 'light');
    } catch {
      // ignore storage errors
    }
  };

  return (
    <div
      className="ambient-mesh text-foreground min-h-[100dvh] flex flex-col relative"
      onDragOver={(e) => {
        e.preventDefault();
        if (!dragOver) setDragOver(true);
      }}
      onDragLeave={(e) => {
        if (e.currentTarget === e.target) setDragOver(false);
      }}
      onDrop={(e) => {
        e.preventDefault();
        setDragOver(false);
        const f = e.dataTransfer.files?.[0];
        if (f) handleUploadFile(f);
      }}
    >
      {/* Hidden shared file input */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".json,.gpx,.geojson,.kml,.csv,application/json,application/gpx+xml"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) handleUploadFile(f);
          e.target.value = '';
        }}
      />

      {/* Full-window drag overlay */}
      {dragOver ? (
        <div className="fixed inset-0 z-50 bg-background/85 backdrop-blur-sm flex items-center justify-center p-6 pointer-events-none">
          <div className="bg-card rounded-2xl px-8 py-6 border-2 border-dashed border-foreground text-center space-y-2 shadow-lg">
            <Upload className="h-6 w-6 mx-auto text-foreground" />
            <p className="text-[16px] font-semibold text-foreground">
              Drop your file to start
            </p>
            <p className="text-[13px] text-muted-foreground">
              Google Maps Timeline JSON, GPX, KML, GeoJSON, or CSV
            </p>
          </div>
        </div>
      ) : null}

      {/* Editorial Navigation Bar */}
      <header className="sticky top-0 z-30 border-b border-black/[0.06] dark:border-white/[0.08] bg-background/60 backdrop-blur-md">
        <nav
          aria-label="Primary navigation"
          className="h-16 max-w-6xl mx-auto px-4 sm:px-8 grid grid-cols-[1fr_auto] md:grid-cols-[1fr_auto_1fr] items-center gap-4"
        >
          {/* Left: Brand Lockup */}
          <div className="flex items-center">
            <a
              href="#top"
              className="inline-flex items-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-md"
            >
              <PathfilmLogo size={30} />
            </a>
          </div>

          {/* Center: Clean, Mathematically Centered Navigation */}
          <div className="hidden md:flex items-center justify-center gap-1">
            <button
              type="button"
              onClick={() => selectSampleDataset('south_india')}
              className="h-8 px-3 rounded-md text-[13px] font-medium text-muted-foreground hover:text-foreground hover:bg-black/[0.04] dark:hover:bg-white/[0.06] transition-colors cursor-pointer"
            >
              Demo
            </button>
            <button
              type="button"
              onClick={() => setCustomTripModalOpen(true)}
              className="h-8 px-3 rounded-md text-[13px] font-medium text-muted-foreground hover:text-foreground hover:bg-black/[0.04] dark:hover:bg-white/[0.06] transition-colors cursor-pointer"
            >
              City builder
            </button>
            <Link
              href="/how-to-export-google-timeline"
              className="h-8 px-3 rounded-md text-[13px] font-medium text-muted-foreground hover:text-foreground hover:bg-black/[0.04] dark:hover:bg-white/[0.06] transition-colors inline-flex items-center"
            >
              Guide
            </Link>
            <a
              href="#faq"
              className="h-8 px-3 rounded-md text-[13px] font-medium text-muted-foreground hover:text-foreground hover:bg-black/[0.04] dark:hover:bg-white/[0.06] transition-colors inline-flex items-center"
            >
              FAQ
            </a>
          </div>

          {/* Right: Utilities + Divider + Primary Action */}
          <div className="flex items-center justify-end gap-1.5">
            <a
              href={GITHUB_URL}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="GitHub repository"
              title="View source on GitHub"
              className="hidden sm:inline-flex h-8 w-8 rounded-md items-center justify-center text-muted-foreground hover:text-foreground hover:bg-black/[0.05] dark:hover:bg-white/[0.07] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <svg
                viewBox="0 0 24 24"
                className="h-4 w-4 fill-current"
                aria-hidden="true"
              >
                <path d="M12 .5C5.65.5.5 5.65.5 12a11.5 11.5 0 0 0 7.86 10.92c.58.1.79-.25.79-.56v-2c-3.2.7-3.87-1.36-3.87-1.36-.52-1.33-1.28-1.68-1.28-1.68-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.2 1.77 1.2 1.03 1.76 2.7 1.25 3.36.96.1-.75.4-1.25.73-1.54-2.55-.29-5.24-1.28-5.24-5.68 0-1.26.45-2.28 1.19-3.09-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.18 1.18a11 11 0 0 1 5.79 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.83 1.19 3.09 0 4.41-2.69 5.39-5.26 5.67.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z" />
              </svg>
            </a>

            <Button
              variant="ghost"
              size="icon"
              onClick={toggleTheme}
              aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
              title={isDark ? 'Light mode' : 'Dark mode'}
              className="h-8 w-8 rounded-md"
            >
              {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </Button>

            <span
              className="hidden sm:block h-4 w-px bg-border mx-1"
              aria-hidden="true"
            />

            <label className="hidden lg:inline-flex h-8 items-center gap-1.5 rounded-md px-2.5 text-[13px] font-medium text-muted-foreground hover:text-foreground hover:bg-black/[0.04] dark:hover:bg-white/[0.06] transition-colors cursor-pointer">
              <input
                type="file"
                accept=".json,application/json"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) loadProjectJson(f);
                  e.target.value = '';
                }}
              />
              <FolderOpen className="h-3.5 w-3.5" />
              <span>Open</span>
            </label>

            <Button
              size="sm"
              onClick={() => fileInputRef.current?.click()}
              className="h-8 px-3.5 rounded-md text-[13px] font-medium"
            >
              <span>Upload</span>
              <ArrowRight className="h-3.5 w-3.5 hidden sm:inline" />
            </Button>

            <Button
              variant="ghost"
              size="icon"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={mobileMenuOpen}
              className="md:hidden h-8 w-8 rounded-md"
            >
              {mobileMenuOpen ? (
                <X className="h-4 w-4" />
              ) : (
                <Menu className="h-4 w-4" />
              )}
            </Button>
          </div>
        </nav>

        {/* Responsive Mobile Menu */}
        {mobileMenuOpen ? (
          <div className="md:hidden border-t border-border bg-background/95 backdrop-blur-md px-4 py-3 space-y-1">
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                selectSampleDataset('south_india');
              }}
              className="w-full h-10 px-3 rounded-md text-left text-[14px] font-medium text-foreground hover:bg-black/[0.04] dark:hover:bg-white/[0.06] cursor-pointer"
            >
              Demo
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                setCustomTripModalOpen(true);
              }}
              className="w-full h-10 px-3 rounded-md text-left text-[14px] font-medium text-foreground hover:bg-black/[0.04] dark:hover:bg-white/[0.06] cursor-pointer"
            >
              City builder
            </button>
            <Link
              href="/how-to-export-google-timeline"
              onClick={() => setMobileMenuOpen(false)}
              className="w-full h-10 px-3 rounded-md flex items-center text-[14px] font-medium text-foreground hover:bg-black/[0.04] dark:hover:bg-white/[0.06]"
            >
              Guide
            </Link>
            <a
              href="#faq"
              onClick={() => setMobileMenuOpen(false)}
              className="w-full h-10 px-3 rounded-md flex items-center text-[14px] font-medium text-foreground hover:bg-black/[0.04] dark:hover:bg-white/[0.06]"
            >
              FAQ
            </a>
            <label className="w-full h-10 px-3 rounded-md flex items-center gap-2 text-[14px] font-medium text-foreground hover:bg-black/[0.04] dark:hover:bg-white/[0.06] cursor-pointer">
              <input
                type="file"
                accept=".json,application/json"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) loadProjectJson(f);
                  e.target.value = '';
                  setMobileMenuOpen(false);
                }}
              />
              <FolderOpen className="h-4 w-4 text-muted-foreground" />
              <span>Open saved project</span>
            </label>
            <a
              href={GITHUB_URL}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setMobileMenuOpen(false)}
              className="w-full h-10 px-3 rounded-md flex items-center gap-2 text-[14px] font-medium text-muted-foreground hover:text-foreground hover:bg-black/[0.04] dark:hover:bg-white/[0.06]"
            >
              <span>GitHub</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </a>
          </div>
        ) : null}
      </header>

      {/* Asymmetrical 12-Column Editorial Hero */}
      <main
        id="top"
        className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-8 py-10 lg:py-14 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center"
      >
        {/* Left Column (7 cols) */}
        <div className="lg:col-span-7 space-y-8 landing-enter">
          <div className="space-y-4">
            <h1 className="text-[clamp(2.5rem,4.7vw,4.1rem)] font-semibold tracking-[-0.04em] leading-[1.03] text-foreground">
              Turn your trips into a{' '}
              <span className="font-serif italic font-normal text-foreground">
                short film.
              </span>
            </h1>
            <p className="text-[16px] sm:text-[17px] leading-[1.6] text-muted-foreground max-w-[46ch]">
              Drop your Google Maps Timeline or pick cities by hand. Your route
              animates right in the browser and stays private on your device.
            </p>
          </div>

          {/* Crisp Upload Surface */}
          <div className="bg-card/90 border border-border rounded-xl p-5 max-w-[540px] space-y-4 shadow-[0_12px_36px_-18px_rgba(15,23,42,0.16)] dark:shadow-[0_16px_42px_-18px_rgba(0,0,0,0.65)]">
            <div className="flex flex-col sm:flex-row gap-2.5">
              <Button
                onClick={() => fileInputRef.current?.click()}
                className="h-11 flex-1 rounded-lg text-[14px] font-medium"
              >
                <Upload className="h-4 w-4" />
                <span>Upload your trips</span>
              </Button>

              <Button
                variant="outline"
                onClick={() => setCustomTripModalOpen(true)}
                className="h-11 px-5 rounded-lg text-[14px] font-medium"
              >
                <MapPinPlus className="h-4 w-4" />
                <span>Pick cities manually</span>
              </Button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-border text-[12px] text-muted-foreground">
              <span className="font-mono">
                Drop anywhere: JSON · GPX · KML · CSV
              </span>
              <button
                type="button"
                onClick={() => setHelpGuideOpen(true)}
                className="text-foreground hover:underline font-medium cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded"
              >
                How to export from Google Maps
              </button>
            </div>
          </div>

          {/* Sample Route Picker with Color Dot Indicators */}
          <div className="space-y-2.5 max-w-[540px]">
            <p className="text-[11px] font-medium uppercase tracking-[0.06em] text-muted-foreground">
              Try a sample route
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {SAMPLE_LIST.map((sample) => (
                <button
                  key={sample.id}
                  type="button"
                  onClick={() => selectSampleDataset(sample.id)}
                  className="text-left px-3 py-2.5 rounded-lg border border-border bg-card/70 hover:bg-card hover:border-foreground/30 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <div className="flex items-center gap-2">
                    <span
                      className="h-2 w-2 rounded-full flex-shrink-0"
                      style={{ backgroundColor: sample.dot }}
                    />
                    <span className="text-[13px] font-medium text-foreground truncate">
                      {sample.label}
                    </span>
                  </div>
                  <div className="text-[11px] font-mono text-muted-foreground mt-1 pl-4 whitespace-nowrap truncate">
                    {sample.meta}
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Minimal Hairline Editorial Notes (no generic icon cards) */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 max-w-[540px] pt-4 border-t border-border">
            <div>
              <div className="text-[13px] font-medium text-foreground">
                Private by design
              </div>
              <p className="text-[12px] text-muted-foreground mt-0.5 leading-relaxed">
                Runs locally in your browser with no uploads.
              </p>
            </div>
            <div>
              <div className="text-[13px] font-medium text-foreground">
                Share-ready formats
              </div>
              <p className="text-[12px] text-muted-foreground mt-0.5 leading-relaxed">
                Export crisp 9:16, 1:1, or 16:9 videos.
              </p>
            </div>
            <div>
              <div className="text-[13px] font-medium text-foreground">
                No account needed
              </div>
              <p className="text-[12px] text-muted-foreground mt-0.5 leading-relaxed">
                Open a file, customize the look, and save.
              </p>
            </div>
          </div>
        </div>

        {/* Right Column (5 cols): Interactive Live 9:16 Preview */}
        <div className="lg:col-span-5 flex flex-col items-center lg:items-end gap-3 landing-enter landing-enter-delay">
          <button
            type="button"
            onClick={() => selectSampleDataset('south_india')}
            aria-label="Open South India sample in studio"
            className="group text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-2xl cursor-pointer"
          >
            <LiveRoutePreview isDark={isDark} />
          </button>
          <div className="w-full max-w-[300px] sm:max-w-[320px] lg:max-w-[340px] flex items-center justify-between px-1 text-[12px]">
            <span className="font-mono text-muted-foreground">
              Kochi to Hyderabad
            </span>
            <button
              type="button"
              onClick={() => selectSampleDataset('south_india')}
              className="inline-flex items-center gap-1 font-medium text-foreground hover:underline cursor-pointer"
            >
              <span>Open in studio</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </main>

      {/* Minimal AEO FAQ Section (crawlable answers + FAQPage JSON-LD) */}
      <section
        id="faq"
        aria-labelledby="faq-heading"
        className="w-full max-w-6xl mx-auto px-4 sm:px-8 py-12 border-t border-border scroll-mt-16"
      >
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              '@context': 'https://schema.org',
              '@type': 'FAQPage',
              mainEntity: FAQ_ITEMS.map((item) => ({
                '@type': 'Question',
                name: item.question,
                acceptedAnswer: {
                  '@type': 'Answer',
                  text: item.answer,
                },
              })),
            }),
          }}
        />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-4 space-y-2">
            <h2
              id="faq-heading"
              className="text-[22px] font-semibold tracking-[-0.025em] text-foreground"
            >
              Frequently asked
            </h2>
            <p className="text-[14px] text-muted-foreground leading-relaxed max-w-[34ch]">
              Quick answers on privacy, supported files, and video exports.
            </p>
          </div>
          <div className="lg:col-span-8 divide-y divide-border border-t lg:border-t-0 border-border">
            {FAQ_ITEMS.map((item) => (
              <div key={item.question} className="py-4 first:lg:pt-0 space-y-1.5">
                <h3 className="text-[15px] font-medium text-foreground">
                  {item.question}
                </h3>
                <p className="text-[14px] leading-[1.6] text-muted-foreground max-w-[64ch]">
                  {item.answer}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Minimal Hairline Footer with SEO Internal Links */}
      <footer className="border-t border-border bg-background/70">
        <div className="max-w-6xl mx-auto px-4 sm:px-8 py-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-[12px] text-muted-foreground">
          <div className="flex items-center gap-2.5">
            <PathfilmLogo size={20} />
            <span className="hidden sm:inline">·</span>
            <span className="hidden sm:inline">
              Private route videos, rendered on your device.
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <Link
              href="/how-to-export-google-timeline"
              className="hover:text-foreground transition-colors"
            >
              Export guide
            </Link>
            <Link
              href="/google-timeline-to-video"
              className="hover:text-foreground transition-colors"
            >
              Timeline to video
            </Link>
            <Link
              href="/gpx-to-video"
              className="hover:text-foreground transition-colors"
            >
              GPX to video
            </Link>
            <Link
              href="/travel-map-animator"
              className="hover:text-foreground transition-colors"
            >
              Map animator
            </Link>
            <a
              href={GITHUB_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-foreground transition-colors"
            >
              GitHub
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
