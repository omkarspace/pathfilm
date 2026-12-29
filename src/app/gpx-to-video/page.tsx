import type { Metadata } from 'next';
import Link from 'next/link';
import SeoPageShell from '@/components/SeoPageShell';

export const metadata: Metadata = {
  title: 'GPX to Video Converter — Animate GPX, KML & GeoJSON',
  description:
    'Turn GPX tracks, KML files, GeoJSON routes, and CSV coordinate logs into smooth animated map videos right in your browser. Free and private.',
  alternates: { canonical: '/gpx-to-video' },
};

export default function GpxToVideoPage() {
  return (
    <SeoPageShell>
      <article className="space-y-10 max-w-[68ch]">
        <header className="space-y-4">
          <p className="text-[11px] font-mono uppercase tracking-[0.06em] text-muted-foreground">
            GPX &amp; Tracks
          </p>
          <h1 className="text-[clamp(2rem,4vw,3rem)] font-semibold tracking-[-0.035em] leading-[1.08]">
            Convert GPX, KML, and GeoJSON tracks into video
          </h1>
          <p className="text-[16px] leading-[1.6] text-muted-foreground">
            Whether your route comes from a GPS watch, cycling computer, hiking
            app, or custom spreadsheet, Pathfilm turns it into an animated map
            film in seconds.
          </p>
        </header>

        <section className="space-y-4 border-t border-border pt-6">
          <h2 className="text-[20px] font-semibold tracking-[-0.02em]">
            Accepted route formats
          </h2>
          <div className="border border-border rounded-lg overflow-hidden divide-y divide-border bg-card/70 text-[14px]">
            <div className="px-4 py-3 flex justify-between gap-4">
              <span className="font-mono font-medium">.gpx</span>
              <span className="text-muted-foreground text-right">
                GPS Exchange Format (watches, Strava, Garmin, Komoot)
              </span>
            </div>
            <div className="px-4 py-3 flex justify-between gap-4">
              <span className="font-mono font-medium">.kml</span>
              <span className="text-muted-foreground text-right">
                Google Earth and Google My Maps routes
              </span>
            </div>
            <div className="px-4 py-3 flex justify-between gap-4">
              <span className="font-mono font-medium">.geojson</span>
              <span className="text-muted-foreground text-right">
                Standard GeoJSON LineString and Point collections
              </span>
            </div>
            <div className="px-4 py-3 flex justify-between gap-4">
              <span className="font-mono font-medium">.csv</span>
              <span className="text-muted-foreground text-right">
                Latitude/longitude columns with optional timestamps
              </span>
            </div>
          </div>
        </section>

        <section className="space-y-3 border-t border-border pt-6">
          <h2 className="text-[20px] font-semibold tracking-[-0.02em]">
            Built for road trips, flights, and adventures
          </h2>
          <p className="text-[15px] leading-[1.6] text-muted-foreground">
            Customize map imagery (NASA Blue Marble, Night City Lights,
            topographic, light gray, dark gray, or offline vector maps), attach
            memory photos to destinations, adjust video length (15s, 30s, 60s,
            or Auto), and save directly from your browser.
          </p>
          <div className="pt-2">
            <Link
              href="/"
              className="inline-flex h-11 px-5 rounded-lg bg-foreground text-background text-[14px] font-medium items-center hover:opacity-90 transition-opacity"
            >
              Open Pathfilm studio
            </Link>
          </div>
        </section>
      </article>
    </SeoPageShell>
  );
}
