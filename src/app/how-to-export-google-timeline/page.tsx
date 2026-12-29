import type { Metadata } from 'next';
import Link from 'next/link';
import SeoPageShell from '@/components/SeoPageShell';
import { SITE_URL } from '@/lib/site';

export const metadata: Metadata = {
  title: 'How to Export Google Maps Timeline (Android & iPhone)',
  description:
    'Step-by-step instructions to export your Google Maps Timeline JSON file on Android and iPhone, then turn it into an animated travel video privately in Pathfilm.',
  alternates: { canonical: '/how-to-export-google-timeline' },
};

const howToJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'HowTo',
  name: 'How to export Google Maps Timeline data and turn it into a video',
  description:
    'Export your Google Maps Timeline JSON file on Android or iPhone and animate it locally in Pathfilm without uploading location history to any server.',
  step: [
    {
      '@type': 'HowToStep',
      name: 'Open Google Maps Timeline settings',
      text: 'On Android, open Settings then Location then Location Services then Timeline. On iPhone, open Google Maps, tap your profile photo, select Your Timeline, tap the menu, and choose Location & privacy settings.',
    },
    {
      '@type': 'HowToStep',
      name: 'Export Timeline data',
      text: 'Select Export Timeline data and save the generated JSON file (for example Timeline.json) to your device or cloud drive.',
    },
    {
      '@type': 'HowToStep',
      name: 'Open Pathfilm in your browser',
      text: `Visit ${SITE_URL} in a modern desktop or mobile browser. No account or app install is needed.`,
    },
    {
      '@type': 'HowToStep',
      name: 'Drop your JSON file and export video',
      text: 'Drop or upload your Timeline JSON file. Choose a date range, map mood, and video format (9:16, 1:1, or 16:9), then click Save video.',
    },
  ],
};

export default function HowToExportPage() {
  return (
    <SeoPageShell>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(howToJsonLd) }}
      />

      <article className="space-y-10 max-w-[68ch]">
        <header className="space-y-4">
          <p className="text-[11px] font-mono uppercase tracking-[0.06em] text-muted-foreground">
            Guide
          </p>
          <h1 className="text-[clamp(2rem,4vw,3rem)] font-semibold tracking-[-0.035em] leading-[1.08]">
            How to export your Google Maps Timeline
          </h1>
          <p className="text-[16px] leading-[1.6] text-muted-foreground">
            Google now stores Timeline data directly on your phone. Follow these
            steps to save your Timeline JSON file and animate it privately in
            Pathfilm.
          </p>
        </header>

        <section className="space-y-3 border-t border-border pt-6">
          <h2 className="text-[20px] font-semibold tracking-[-0.02em]">
            On Android
          </h2>
          <ol className="space-y-2.5 text-[15px] leading-[1.6] text-foreground list-decimal list-inside">
            <li>Open your phone <strong>Settings</strong> app.</li>
            <li>Go to <strong>Location</strong> then <strong>Location services</strong> then <strong>Timeline</strong>.</li>
            <li>Tap <strong>Export Timeline data</strong>.</li>
            <li>Choose a folder and save the file (usually named <code className="font-mono text-[13px] px-1 py-0.5 rounded bg-black/[0.06] dark:bg-white/[0.08]">Timeline.json</code>).</li>
          </ol>
        </section>

        <section className="space-y-3 border-t border-border pt-6">
          <h2 className="text-[20px] font-semibold tracking-[-0.02em]">
            On iPhone
          </h2>
          <ol className="space-y-2.5 text-[15px] leading-[1.6] text-foreground list-decimal list-inside">
            <li>Open the <strong>Google Maps</strong> app.</li>
            <li>Tap your profile photo in the top right, then select <strong>Your Timeline</strong>.</li>
            <li>Tap the three-dot menu and choose <strong>Location &amp; privacy settings</strong>.</li>
            <li>Tap <strong>Export Timeline data</strong> and save the JSON file to the Files app.</li>
          </ol>
        </section>

        <section className="space-y-4 border-t border-border pt-6">
          <h2 className="text-[20px] font-semibold tracking-[-0.02em]">
            Animate it in Pathfilm
          </h2>
          <p className="text-[15px] leading-[1.6] text-muted-foreground">
            Once your file is saved, drop it onto Pathfilm. Everything runs
            inside your browser so your location history never leaves your
            device. You can trim dates, pick a map mood, and export a 9:16, 1:1,
            or 16:9 video or PNG summary poster.
          </p>
          <div className="pt-2">
            <Link
              href="/"
              className="inline-flex h-11 px-5 rounded-lg bg-foreground text-background text-[14px] font-medium items-center hover:opacity-90 transition-opacity"
            >
              Upload your Timeline in Pathfilm
            </Link>
          </div>
        </section>
      </article>
    </SeoPageShell>
  );
}
