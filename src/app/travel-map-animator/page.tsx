import type { Metadata } from 'next';
import Link from 'next/link';
import SeoPageShell from '@/components/SeoPageShell';

export const metadata: Metadata = {
  title: 'Private Travel Map Animator — No Uploads, No Account',
  description:
    'A free, browser-based travel map animator designed for privacy. Compare client-side Pathfilm with cloud-upload route video apps.',
  alternates: { canonical: '/travel-map-animator' },
};

export default function TravelMapAnimatorPage() {
  return (
    <SeoPageShell>
      <article className="space-y-10 max-w-[68ch]">
        <header className="space-y-4">
          <p className="text-[11px] font-mono uppercase tracking-[0.06em] text-muted-foreground">
            Overview
          </p>
          <h1 className="text-[clamp(2rem,4vw,3rem)] font-semibold tracking-[-0.035em] leading-[1.08]">
            A private travel map animator that runs in your browser
          </h1>
          <p className="text-[16px] leading-[1.6] text-muted-foreground">
            Most map video apps require uploading years of personal location
            history to a remote server or creating a paid account. Pathfilm
            keeps everything local on your device.
          </p>
        </header>

        <section className="space-y-4 border-t border-border pt-6">
          <h2 className="text-[20px] font-semibold tracking-[-0.02em]">
            Pathfilm vs. cloud-based route animators
          </h2>
          <div className="border border-border rounded-lg overflow-hidden bg-card/70 text-[13px]">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-border bg-black/[0.03] dark:bg-white/[0.04]">
                  <th className="px-4 py-3 font-medium text-foreground">Feature</th>
                  <th className="px-4 py-3 font-semibold text-foreground">Pathfilm</th>
                  <th className="px-4 py-3 font-medium text-muted-foreground">Typical cloud apps</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                <tr>
                  <td className="px-4 py-3 text-foreground">Location data privacy</td>
                  <td className="px-4 py-3 font-medium text-foreground">100% local in browser</td>
                  <td className="px-4 py-3 text-muted-foreground">Uploaded to remote server</td>
                </tr>
                <tr>
                  <td className="px-4 py-3 text-foreground">Account required</td>
                  <td className="px-4 py-3 font-medium text-foreground">No</td>
                  <td className="px-4 py-3 text-muted-foreground">Usually required</td>
                </tr>
                <tr>
                  <td className="px-4 py-3 text-foreground">Google Maps Timeline JSON</td>
                  <td className="px-4 py-3 font-medium text-foreground">Supported up to 150 MB</td>
                  <td className="px-4 py-3 text-muted-foreground">Varies or limited</td>
                </tr>
                <tr>
                  <td className="px-4 py-3 text-foreground">GPX, KML, GeoJSON, CSV</td>
                  <td className="px-4 py-3 font-medium text-foreground">All supported</td>
                  <td className="px-4 py-3 text-muted-foreground">Often GPX only</td>
                </tr>
                <tr>
                  <td className="px-4 py-3 text-foreground">Aspect ratios</td>
                  <td className="px-4 py-3 font-medium text-foreground">9:16, 1:1, 16:9</td>
                  <td className="px-4 py-3 text-muted-foreground">Often watermarked or locked</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <div className="pt-2">
          <Link
            href="/"
            className="inline-flex h-11 px-5 rounded-lg bg-foreground text-background text-[14px] font-medium items-center hover:opacity-90 transition-opacity"
          >
            Try Pathfilm free
          </Link>
        </div>
      </article>
    </SeoPageShell>
  );
}
