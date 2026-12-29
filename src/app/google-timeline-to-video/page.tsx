import type { Metadata } from 'next';
import Link from 'next/link';
import SeoPageShell from '@/components/SeoPageShell';

export const metadata: Metadata = {
  title: 'Google Maps Timeline to Video Maker (Private & Free)',
  description:
    'Convert your Google Maps Timeline JSON into a clean animated travel video directly in your browser. Zero uploads, keyless maps, and 9:16 / 1:1 / 16:9 exports.',
  alternates: { canonical: '/google-timeline-to-video' },
};

export default function GoogleTimelineToVideoPage() {
  return (
    <SeoPageShell>
      <article className="space-y-10 max-w-[68ch]">
        <header className="space-y-4">
          <p className="text-[11px] font-mono uppercase tracking-[0.06em] text-muted-foreground">
            Google Timeline
          </p>
          <h1 className="text-[clamp(2rem,4vw,3rem)] font-semibold tracking-[-0.035em] leading-[1.08]">
            Turn Google Maps Timeline into an animated video
          </h1>
          <p className="text-[16px] leading-[1.6] text-muted-foreground">
            Pathfilm transforms exported Google Maps Timeline JSON files into
            crisp, shareable travel recap films without uploading your location
            history to a server.
          </p>
        </header>

        <section className="grid grid-cols-1 sm:grid-cols-3 gap-6 border-t border-border pt-6">
          <div>
            <h2 className="text-[14px] font-semibold text-foreground">
              Private local parsing
            </h2>
            <p className="text-[13px] text-muted-foreground mt-1 leading-relaxed">
              Handles Timeline JSON files up to 150 MB directly in browser
              memory. Nothing is transmitted or stored externally.
            </p>
          </div>
          <div>
            <h2 className="text-[14px] font-semibold text-foreground">
              Exact path fidelity
            </h2>
            <p className="text-[13px] text-muted-foreground mt-1 leading-relaxed">
              Draws continuous routes that follow your recorded waypoints, plus
              smooth great-circle arcs for long flights.
            </p>
          </div>
          <div>
            <h2 className="text-[14px] font-semibold text-foreground">
              Editorial end card
            </h2>
            <p className="text-[13px] text-muted-foreground mt-1 leading-relaxed">
              Automatically totals distance, trips, cities visited, and peak
              travel month in a clean poster frame.
            </p>
          </div>
        </section>

        <section className="space-y-3 border-t border-border pt-6">
          <h2 className="text-[20px] font-semibold tracking-[-0.02em]">
            Supported exports
          </h2>
          <p className="text-[15px] leading-[1.6] text-muted-foreground">
            Export videos at 720p or 1080p in <strong>9:16</strong> (Instagram
            Reels, YouTube Shorts, TikTok), <strong>1:1</strong> (square feed),
            or <strong>16:9</strong> (YouTube and wide screens). You can also
            download a high-resolution PNG summary poster.
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              href="/"
              className="inline-flex h-11 px-5 rounded-lg bg-foreground text-background text-[14px] font-medium items-center hover:opacity-90 transition-opacity"
            >
              Start with your file
            </Link>
            <Link
              href="/how-to-export-google-timeline"
              className="inline-flex h-11 px-5 rounded-lg border border-border bg-card text-foreground text-[14px] font-medium items-center hover:border-foreground/30 transition-colors"
            >
              How to export Timeline JSON
            </Link>
          </div>
        </section>
      </article>
    </SeoPageShell>
  );
}
