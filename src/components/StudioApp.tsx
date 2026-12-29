'use client';

import React from 'react';
import dynamic from 'next/dynamic';
import { StudioProvider, useStudio } from '@/context/StudioContext';
import LandingPage from '@/components/LandingPage';
import Modals from '@/components/Modals';

// Lazy-load heavy Studio UI only after the user loads or creates a trip
const StudioHeader = dynamic(() => import('@/components/StudioHeader'), {
  ssr: false,
});
const StudioInspector = dynamic(() => import('@/components/StudioInspector'), {
  ssr: false,
});
const StudioStage = dynamic(() => import('@/components/StudioStage'), {
  ssr: false,
});

function StudioShell() {
  const { hasData } = useStudio();

  return (
    <>
      <a
        href="#top"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[100] focus:px-4 focus:py-2 focus:rounded-xl focus:bg-foreground focus:text-background focus:text-[13px] focus:font-medium"
      >
        Skip to content
      </a>
      <Modals />
      {hasData ? (
        <div className="ambient-mesh text-foreground h-[100dvh] overflow-hidden flex flex-col">
          <StudioHeader />
          <div className="flex-1 flex flex-col lg:flex-row min-h-0 overflow-hidden relative">
            <StudioInspector />
            <StudioStage />
          </div>
        </div>
      ) : (
        <LandingPage />
      )}
    </>
  );
}

export default function StudioApp() {
  return (
    <StudioProvider>
      <StudioShell />
    </StudioProvider>
  );
}
