'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Download,
  FolderOpen,
  Keyboard,
  Moon,
  MoreHorizontal,
  Plus,
  Redo2,
  RotateCcw,
  Share2,
  Sun,
  Undo2,
} from 'lucide-react';
import { PathfilmMark } from '@/components/PathfilmLogo';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { useStudio } from '@/context/StudioContext';
import { fmtDist } from '@/lib/geo';
import { GITHUB_URL } from '@/lib/site';
import { cn } from '@/lib/utils';
import type { AspectRatio } from '@/types/studio';

const ASPECT_OPTIONS: AspectRatio[] = ['9:16', '1:1', '16:9'];

export default function StudioHeader() {
  const {
    settings,
    updateSettings,
    hasData,
    activeTrips,
    activeKm,
    canUndo,
    canRedo,
    undo,
    redo,
    clearData,
    saveProjectJson,
    loadProjectJson,
    resetDefaults,
    setShortcutsModalOpen,
    setCustomTripModalOpen,
    setExportModalOpen,
  } = useStudio();

  const [menuOpen, setMenuOpen] = useState(false);
  const [isDark, setIsDark] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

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

  useEffect(() => {
    if (!menuOpen) return;
    const onClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    window.addEventListener('mousedown', onClick);
    return () => window.removeEventListener('mousedown', onClick);
  }, [menuOpen]);

  return (
    <header className="glass-header h-14 flex-shrink-0 border-b border-border px-3 sm:px-4 grid grid-cols-[1fr_auto] lg:grid-cols-[1fr_auto_1fr] items-center gap-3 z-30">
      {/* Left: Home Return + Brand + Editable Title & Live Summary */}
      <div className="flex items-center gap-2 min-w-0">
        <button
          type="button"
          onClick={clearData}
          title="Back to Pathfilm home"
          aria-label="Back to Pathfilm home"
          className="h-8 px-1.5 rounded-md flex items-center gap-1.5 text-muted-foreground hover:text-foreground hover:bg-black/[0.05] dark:hover:bg-white/[0.07] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring flex-shrink-0"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <PathfilmMark size={24} className="text-foreground" />
        </button>

        <Separator orientation="vertical" className="h-5 hidden sm:block" />

        <div className="flex flex-col min-w-0">
          <input
            type="text"
            value={settings.title}
            maxLength={80}
            aria-label="Trip title"
            onChange={(e) => updateSettings({ title: e.target.value })}
            className="h-6 bg-transparent hover:bg-black/[0.04] dark:hover:bg-white/[0.06] focus:bg-card border border-transparent focus:border-border rounded px-1.5 text-[13px] font-semibold tracking-[-0.01em] text-foreground w-32 sm:w-52 truncate focus:outline-none transition-colors leading-tight"
          />
          {hasData ? (
            <span className="px-1.5 text-[11px] font-mono tabular-nums text-muted-foreground leading-none truncate">
              {activeTrips.length} {activeTrips.length === 1 ? 'trip' : 'trips'} ·{' '}
              {fmtDist(activeKm, settings.unit)}
            </span>
          ) : null}
        </div>
      </div>

      {/* Center (Desktop): Integrated Aspect Switcher + Undo/Redo */}
      <div className="hidden lg:flex items-center justify-center gap-2">
        <div
          role="group"
          aria-label="Video aspect ratio"
          className="p-0.5 rounded-lg bg-black/[0.05] dark:bg-white/[0.07] border border-border flex items-center gap-0.5"
        >
          {ASPECT_OPTIONS.map((id) => {
            const active = settings.aspect === id;
            return (
              <button
                key={id}
                type="button"
                aria-pressed={active}
                onClick={() => updateSettings({ aspect: id }, true)}
                className={cn(
                  'h-7 px-2.5 rounded-md text-[11px] font-mono font-medium transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                  active
                    ? 'bg-card text-foreground shadow-sm border border-border/80'
                    : 'text-muted-foreground hover:text-foreground border border-transparent'
                )}
              >
                {id}
              </button>
            );
          })}
        </div>

        <Separator orientation="vertical" className="h-5" />

        <div className="flex items-center gap-0.5">
          <Button
            variant="ghost"
            size="icon-sm"
            disabled={!canUndo}
            onClick={undo}
            aria-label="Undo"
            title="Undo (Ctrl+Z)"
            className="h-8 w-8 rounded-md"
          >
            <Undo2 className="h-3.5 w-3.5" />
          </Button>
          <Button
            variant="ghost"
            size="icon-sm"
            disabled={!canRedo}
            onClick={redo}
            aria-label="Redo"
            title="Redo (Ctrl+Shift+Z)"
            className="h-8 w-8 rounded-md"
          >
            <Redo2 className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>

      {/* Right: Utility Controls + Primary Export CTA */}
      <div className="flex items-center justify-end gap-1.5 flex-shrink-0">
        <Button
          variant="ghost"
          size="icon-sm"
          onClick={() => setShortcutsModalOpen(true)}
          aria-label="Keyboard shortcuts"
          title="Keyboard shortcuts (?)"
          className="hidden sm:inline-flex h-8 w-8 rounded-md"
        >
          <Keyboard className="h-4 w-4" />
        </Button>

        <Button
          variant="ghost"
          size="icon-sm"
          onClick={toggleTheme}
          aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
          title={isDark ? 'Light mode' : 'Dark mode'}
          className="h-8 w-8 rounded-md"
        >
          {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </Button>

        <div ref={menuRef} className="relative">
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="More options"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((v) => !v)}
            className="h-8 w-8 rounded-md"
          >
            <MoreHorizontal className="h-4 w-4" />
          </Button>

          {menuOpen ? (
            <div
              role="menu"
              className="animate-dialog-in bg-card border border-border shadow-xl absolute right-0 mt-2 w-52 rounded-xl p-1.5 z-50 text-[13px]"
            >
              {/* Mobile-only quick aspect switcher */}
              <div className="lg:hidden px-2 py-1.5 mb-1">
                <div className="text-[11px] font-medium text-muted-foreground mb-1.5">
                  Video format
                </div>
                <div className="grid grid-cols-3 gap-1">
                  {ASPECT_OPTIONS.map((id) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => {
                        updateSettings({ aspect: id }, true);
                        setMenuOpen(false);
                      }}
                      className={cn(
                        'h-7 rounded-md text-[11px] font-mono font-medium border cursor-pointer',
                        settings.aspect === id
                          ? 'bg-foreground text-background border-foreground'
                          : 'border-border text-muted-foreground hover:text-foreground'
                      )}
                    >
                      {id}
                    </button>
                  ))}
                </div>
              </div>
              <Separator className="lg:hidden my-1.5" />

              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setMenuOpen(false);
                  setCustomTripModalOpen(true);
                }}
                className="w-full px-2.5 py-2 rounded-lg text-left text-foreground hover:bg-black/[0.05] dark:hover:bg-white/[0.07] flex items-center gap-2.5 transition-colors cursor-pointer"
              >
                <Plus className="h-4 w-4 text-muted-foreground" />
                <span>Add a trip</span>
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setMenuOpen(false);
                  saveProjectJson();
                }}
                className="w-full px-2.5 py-2 rounded-lg text-left text-foreground hover:bg-black/[0.05] dark:hover:bg-white/[0.07] flex items-center gap-2.5 transition-colors cursor-pointer"
              >
                <Download className="h-4 w-4 text-muted-foreground" />
                <span>Save project file</span>
              </button>
              <label
                role="menuitem"
                className="w-full px-2.5 py-2 rounded-lg text-left text-foreground hover:bg-black/[0.05] dark:hover:bg-white/[0.07] flex items-center gap-2.5 cursor-pointer transition-colors"
              >
                <input
                  type="file"
                  accept=".json,application/json"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) loadProjectJson(f);
                    e.target.value = '';
                    setMenuOpen(false);
                  }}
                />
                <FolderOpen className="h-4 w-4 text-muted-foreground" />
                <span>Open saved file</span>
              </label>

              <Separator className="my-1.5" />

              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setMenuOpen(false);
                  setShortcutsModalOpen(true);
                }}
                className="sm:hidden w-full px-2.5 py-2 rounded-lg text-left text-foreground hover:bg-black/[0.05] dark:hover:bg-white/[0.07] flex items-center gap-2.5 transition-colors cursor-pointer"
              >
                <Keyboard className="h-4 w-4 text-muted-foreground" />
                <span>Keyboard tips</span>
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setMenuOpen(false);
                  resetDefaults();
                }}
                className="w-full px-2.5 py-2 rounded-lg text-left text-muted-foreground hover:text-foreground hover:bg-black/[0.05] dark:hover:bg-white/[0.07] flex items-center gap-2.5 transition-colors cursor-pointer"
              >
                <RotateCcw className="h-4 w-4" />
                <span>Reset settings</span>
              </button>
              <a
                href={GITHUB_URL}
                target="_blank"
                rel="noopener noreferrer"
                role="menuitem"
                onClick={() => setMenuOpen(false)}
                className="w-full px-2.5 py-2 rounded-lg text-left text-muted-foreground hover:text-foreground hover:bg-black/[0.05] dark:hover:bg-white/[0.07] flex items-center gap-2.5 transition-colors"
              >
                <svg
                  viewBox="0 0 24 24"
                  className="h-4 w-4 fill-current"
                  aria-hidden="true"
                >
                  <path d="M12 .5C5.65.5.5 5.65.5 12a11.5 11.5 0 0 0 7.86 10.92c.58.1.79-.25.79-.56v-2c-3.2.7-3.87-1.36-3.87-1.36-.52-1.33-1.28-1.68-1.28-1.68-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.2 1.77 1.2 1.03 1.76 2.7 1.25 3.36.96.1-.75.4-1.25.73-1.54-2.55-.29-5.24-1.28-5.24-5.68 0-1.26.45-2.28 1.19-3.09-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.18 1.18a11 11 0 0 1 5.79 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.83 1.19 3.09 0 4.41-2.69 5.39-5.26 5.67.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z" />
                </svg>
                <span>GitHub</span>
              </a>
            </div>
          ) : null}
        </div>

        <Button
          size="sm"
          disabled={!hasData}
          onClick={() => setExportModalOpen(true)}
          className="h-8 px-3 sm:px-3.5 rounded-md text-[13px] font-medium"
        >
          <Share2 className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Save video</span>
          <span className="sm:hidden">Save</span>
        </Button>
      </div>
    </header>
  );
}
