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

// Instant SSR vector route preview (0ms first paint, zero canvas hydration delay)
function LiveRoutePreview() {
  const pathPoints = PREVIEW_STOPS.map((p) => `${p.x * 360},${p.y * 640}`).join(
    ' '
  );

  return (
    <div className="relative w-full max-w-[300px] sm:max-w-[320px] lg:max-w-[340px] aspect-[9/16] rounded-2xl overflow-hidden border border-border bg-gradient-to-br from-[#f4f2ed] via-[#eaeef3] to-[#e1e6ee] dark:from-[#0d121a] dark:via-[#121926] dark:to-[#090c12] shadow-[0_24px_56px_-24px_rgba(15,23,42,0.28)] dark:shadow-[0_28px_68px_-20px_rgba(0,0,0,0.85)]">
      {/* Crisp vector map backdrop & route */}
      <svg
        viewBox="0 0 360 640"
        className="w-full h-full block"
        role="img"
        aria-label="Preview of an animated South India travel route reel"
      >
        <defs>
          <linearGradient id="lp-route-grad" x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#f97316" />
            <stop offset="55%" stopColor="#ec4899" />
            <stop offset="100%" stopColor="#6366f1" />
          </linearGradient>
          <radialGradient id="lp-pin-glow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#f97316" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#f97316" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Subtle latitude / longitude grid */}
        <g className="stroke-zinc-900/[0.05] dark:stroke-white/[0.04]" strokeWidth="1">
          {[45, 90, 135, 180, 225, 270, 315].map((x) => (
            <line key={`v-${x}`} x1={x} y1="0" x2={x} y2="640" />
          ))}
          {[56, 112, 168, 224, 280, 336, 392, 448, 504, 560].map((y) => (
            <line key={`h-${y}`} x1="0" y1={y} x2="360" y2={y} />
          ))}
        </g>

        {/* Faint topographic rings */}
        <g
          fill="none"
          className="stroke-slate-600/[0.08] dark:stroke-slate-400/[0.07]"
          strokeWidth="1.1"
        >
          <ellipse cx="130" cy="282" rx="124" ry="82" transform="rotate(-20 130 282)" />
          <ellipse cx="130" cy="282" rx="82" ry="52" transform="rotate(-20 130 282)" />
          <ellipse cx="245" cy="160" rx="94" ry="66" transform="rotate(-20 245 160)" />
          <ellipse cx="245" cy="160" rx="56" ry="38" transform="rotate(-20 245 160)" />
        </g>

        {/* Faint base route */}
        <polyline
          points={pathPoints}
          fill="none"
          className="stroke-zinc-900/10 dark:stroke-white/12"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Crisp gradient route line */}
        <polyline
          points={pathPoints}
          fill="none"
          stroke="url(#lp-route-grad)"
          strokeWidth="3.4"
          strokeLinecap="round"
          strokeLinejoin="round"
          pathLength="100"
          className="lp-route-draw"
        />

        {/* City pins & cleanly spaced labels */}
        {PREVIEW_STOPS.map((stop, idx) => {
          const sx = stop.x * 360;
          const sy = stop.y * 640;
          const isLeft = idx % 2 === 0;
          const isLast = idx === PREVIEW_STOPS.length - 1;
          return (
            <g key={stop.name}>
              <circle cx={sx} cy={sy} r={isLast ? 18 : 14} fill="url(#lp-pin-glow)" />
              <circle
                cx={sx}
                cy={sy}
                r={isLast ? 5.2 : 3.8}
                fill={isLast ? '#ffffff' : '#f97316'}
                stroke={isLast ? '#f97316' : undefined}
                strokeWidth={isLast ? 2.4 : 0}
                className={!isLast ? 'stroke-[#f4f2ed] dark:stroke-[#0d121a]' : undefined}
              />
              <text
                x={sx + (isLeft ? 12 : -14)}
                y={sy + 4}
                textAnchor={isLeft ? 'start' : 'end'}
                className="fill-zinc-900 dark:fill-slate-100 text-[11px] font-semibold"
                style={{ fontFamily: 'Inter, system-ui, sans-serif' }}
              >
                {stop.name}
              </text>
            </g>
          );
        })}
      </svg>

      {/* Instant HTML Strava-inspired borderless bottom poster overlay */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[44%] bg-gradient-to-t from-[#f4f2ed] via-[#f4f2ed]/85 to-transparent dark:from-[#090c12] dark:via-[#090c12]/85 flex flex-col justify-end px-6 pb-6">
        <div className="flex gap-0.5 mb-2.5">
          <span className="h-[3px] w-6 bg-[#f97316]" />
          <span className="h-[3px] w-6 bg-[#ec4899]" />
          <span className="h-[3px] w-6 bg-[#38bdf8]" />
        </div>

        <div className="font-mono text-[10px] font-semibold tracking-[0.06em] text-[#ea580c] dark:text-[#fb923c]">
          SAMPLE REEL · 9:16
        </div>
        <div className="text-[24px] font-bold tracking-[-0.03em] text-zinc-950 dark:text-white leading-tight mt-0.5">
          South India
        </div>

        <div className="h-px w-full bg-zinc-950/15 dark:bg-white/15 my-3" />

        <div className="grid grid-cols-[1.4fr_1fr] items-end gap-4">
          <div>
            <div className="flex items-baseline gap-1.5 leading-none">
              <span className="text-[28px] font-extrabold tracking-[-0.03em] tabular-nums text-zinc-950 dark:text-white">
                1,790
              </span>
              <span className="font-mono text-[11px] font-semibold text-zinc-500 dark:text-white/55">
                KM
              </span>
            </div>
            <div className="font-mono text-[9.5px] font-semibold tracking-[0.06em] text-zinc-500 dark:text-white/55 mt-1">
              DISTANCE
            </div>
          </div>

          <div>
            <div className="text-[24px] font-bold tracking-[-0.02em] leading-none tabular-nums text-zinc-950 dark:text-white">
              6
            </div>
            <div className="font-mono text-[9.5px] font-semibold tracking-[0.06em] text-zinc-500 dark:text-white/55 mt-1">
              STOPS
            </div>
          </div>
        </div>

        <div className="h-[2px] w-full bg-zinc-950/12 dark:bg-white/15 mt-4 overflow-hidden rounded-full">
          <div className="h-full w-full bg-[#f97316]" />
        </div>
      </div>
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
            <LiveRoutePreview />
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
