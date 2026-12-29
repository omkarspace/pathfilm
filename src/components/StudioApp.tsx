'use client';

import React from 'react';
import { StudioProvider, useStudio } from '@/context/StudioContext';
import LandingPage from '@/components/LandingPage';
import Modals from '@/components/Modals';
import StudioHeader from '@/components/StudioHeader';
import StudioInspector from '@/components/StudioInspector';
import StudioStage from '@/components/StudioStage';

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
