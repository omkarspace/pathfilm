'use client';

import React, { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { useStudio } from '@/context/StudioContext';
import DatesTab from '@/components/inspector/DatesTab';
import StyleTab from '@/components/inspector/StyleTab';
import TripsTab from '@/components/inspector/TripsTab';
import { cn } from '@/lib/utils';
import type { SidebarSection } from '@/types/studio';

const SECTIONS: { id: SidebarSection; label: string }[] = [
  { id: 'data', label: 'Journey' },
  { id: 'look', label: 'Look' },
  { id: 'trips', label: 'Places' },
];

type PanelSize = 'compact' | 'default' | 'tall';

const PANEL_HEIGHT_CLASS: Record<PanelSize, string> = {
  compact: 'h-[28%]',
  default: 'h-[45%]',
  tall: 'h-[66%]',
};

export default function StudioInspector() {
  const { activeSection, setActiveSection, isFullscreen, activeTrips } =
    useStudio();
  const [panelSize, setPanelSize] = useState<PanelSize>('default');

  if (isFullscreen) return null;

  const cyclePanel = () => {
    setPanelSize((cur) =>
      cur === 'default' ? 'tall' : cur === 'tall' ? 'compact' : 'default'
    );
  };

  return (
    <aside
      className={cn(
        'glass-panel order-2 lg:order-1 w-full lg:w-[356px] flex-shrink-0 border-t lg:border-t-0 lg:border-r border-border flex flex-col lg:h-full min-h-0 z-20 transition-[height] duration-200 ease-out lg:transition-none',
        PANEL_HEIGHT_CLASS[panelSize]
      )}
    >
      {/* Clean Tab Bar + Mobile Panel Height Toggle */}
      <div className="px-3.5 py-2.5 lg:p-3.5 border-b border-border flex-shrink-0 flex items-center gap-2">
        <div
          role="tablist"
          aria-label="Customize your video"
          className="flex-1 grid grid-cols-3 p-0.5 rounded-lg bg-black/[0.05] dark:bg-white/[0.06] border border-border"
        >
          {SECTIONS.map((s) => {
            const active = activeSection === s.id;
            return (
              <button
                key={s.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveSection(s.id)}
                className={cn(
                  'h-9 lg:h-8 rounded-md text-[13px] font-medium transition-colors cursor-pointer flex items-center justify-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                  active
                    ? 'bg-card text-foreground shadow-sm border border-border/80'
                    : 'text-muted-foreground hover:text-foreground border border-transparent'
                )}
              >
                <span>{s.label}</span>
                {s.id === 'trips' && activeTrips.length > 0 ? (
                  <span className="text-[11px] font-mono opacity-65">
                    {activeTrips.length}
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>

        {/* Simple deterministic height toggle on mobile (no drag physics/bounce) */}
        <button
          type="button"
          onClick={cyclePanel}
          aria-label={
            panelSize === 'tall'
              ? 'Minimize controls'
              : 'Expand controls panel'
          }
          title={panelSize === 'tall' ? 'Shrink panel' : 'Expand panel'}
          className="lg:hidden h-9 w-9 flex-shrink-0 rounded-md border border-border bg-card/70 text-muted-foreground hover:text-foreground flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          {panelSize === 'tall' ? (
            <ChevronDown className="h-4 w-4" />
          ) : (
            <ChevronUp className="h-4 w-4" />
          )}
        </button>
      </div>

      {/* Scrollable Inspector Body */}
      <div className="flex-1 overflow-y-auto overscroll-contain p-4">
        {activeSection === 'data' ? <DatesTab /> : null}
        {activeSection === 'look' ? <StyleTab /> : null}
        {activeSection === 'trips' ? <TripsTab /> : null}
      </div>
    </aside>
  );
}
