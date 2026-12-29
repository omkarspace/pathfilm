import React from 'react';
import Link from 'next/link';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import PathfilmLogo from '@/components/PathfilmLogo';
import { GITHUB_URL } from '@/lib/site';

interface SeoPageShellProps {
  children: React.ReactNode;
}

export default function SeoPageShell({ children }: SeoPageShellProps) {
  return (
    <div className="ambient-mesh min-h-[100dvh] flex flex-col text-foreground">
      <header className="sticky top-0 z-30 h-16 border-b border-border bg-background/85 backdrop-blur-md">
        <nav
          aria-label="Primary navigation"
          className="h-full max-w-4xl mx-auto px-4 sm:px-8 flex items-center justify-between gap-4"
        >
          <Link
            href="/"
            className="flex items-center rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <PathfilmLogo size={26} />
          </Link>

          <Link
            href="/"
            className="inline-flex h-9 px-3.5 rounded-md bg-foreground text-background text-[13px] font-medium items-center gap-1.5 hover:opacity-90 transition-opacity"
          >
            <span>Open studio</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </nav>
      </header>

      <main className="flex-1 w-full max-w-4xl mx-auto px-4 sm:px-8 py-10 sm:py-14 space-y-10">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-[13px] text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to Pathfilm</span>
        </Link>

        {children}
      </main>

      <footer className="border-t border-border bg-background/70">
        <div className="max-w-4xl mx-auto px-4 sm:px-8 py-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-[12px] text-muted-foreground">
          <PathfilmLogo size={20} />
          <div className="flex flex-wrap gap-x-4 gap-y-2">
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
