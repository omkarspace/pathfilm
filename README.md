<div align="center">
  <img src="./public/logo-icon.svg" alt="Pathfilm logo" width="68" height="68" />
  <h1>Pathfilm</h1>
  <p>
    <strong>Turn your trips into a short film.</strong><br />
    Convert Google Maps Timeline, GPX, KML, GeoJSON, CSV, or manually picked cities into clean animated travel videos — 100% private in your browser.
  </p>

  <p>
    <a href="https://github.com/omkarspace/pathfilm/issues">Report Bug</a>
    ·
    <a href="https://github.com/omkarspace/pathfilm/issues">Request Feature</a>
    ·
    <a href="./src/app/how-to-export-google-timeline/page.tsx">Export Guide</a>
  </p>

  <p>
    <img src="https://img.shields.io/badge/Next.js-15-black?logo=next.js" alt="Next.js 15" />
    <img src="https://img.shields.io/badge/React-19-149eca?logo=react&logoColor=white" alt="React 19" />
    <img src="https://img.shields.io/badge/TypeScript-5.8-3178c6?logo=typescript&logoColor=white" alt="TypeScript 5.8" />
    <img src="https://img.shields.io/badge/Tailwind_CSS-v4-38bdf8?logo=tailwindcss&logoColor=white" alt="Tailwind CSS v4" />
    <img src="https://img.shields.io/badge/License-MIT-green.svg" alt="MIT License" />
  </p>
</div>

---

## Why Pathfilm?

Most map video apps require uploading years of personal location history to a cloud server or creating a paid account. **Pathfilm** runs entirely in your browser:

- **100% client-side privacy** — location files never leave your device.
- **No account or API keys** — works out of the box with keyless map styles.
- **Exact path rendering** — draws unified, smooth polylines that follow your recorded waypoints, plus great-circle arcs for long flights.
- **Share-ready exports** — `9:16`, `1:1`, and `16:9` videos (720p & 1080p) plus editorial PNG summary posters.

## Features

### Studio Workspace
- **Journey** — Switch data sources, pick date presets or custom ranges, inspect cities visited and days away, jump to highlights, and filter by mode or month.
- **Look** — Quick video length (`Auto`, `15s`, `30s`, `60s`), 6 curated visual moods with SVG previews, grouped controls (**Map & labels**, **Route & marker**, **Frame & finish**), color palettes, and custom moving icons (dot, auto, emoji, or photo).
- **Places** — Search, reorder, toggle visibility, solo a trip, adjust pacing, attach destination memory photos, and jump directly to any route leg.

### Ending Poster Card
A borderless, Strava-inspired editorial overlay that blends into the map with:
- Multi-segment color bar using your actual trip colors
- Left-aligned title and date eyebrow
- Athletic tabular KPI row (**Distance**, **Trips**, **Cities**, plus **Peak Month / Days Away** on `16:9`)
- Earth circumference comparison with hairline progress indicator
- Automatic light/dark contrast matching your chosen map style

### Keyless Map Styles
- NASA Blue Marble Satellite
- Night City Lights
- Esri Dark Gray / Light Gray / Topo
- National Geographic World Map
- World Street Map
- Offline vector fallback

### Additional Highlights
- Light & Dark UI themes
- Undo / Redo history (`Ctrl/Cmd + Z`, `Ctrl/Cmd + Shift + Z`)
- Save & reopen full project JSON files (including custom trips and ordering)
- SEO, AEO, and GEO ready (`robots.ts`, `sitemap.ts`, `manifest.ts`, `opengraph-image.tsx`, `public/llms.txt`, and `WebSite` / `SoftwareApplication` / `FAQPage` / `HowTo` JSON-LD)
- Dedicated landing and guide pages (`/how-to-export-google-timeline`, `/google-timeline-to-video`, `/gpx-to-video`, `/travel-map-animator`)

---

## Supported Formats

| Input Format | Notes |
| --- | --- |
| **Google Maps Timeline (`.json`)** | Exported directly from Android or iPhone settings (up to 150 MB) |
| **GPX (`.gpx`)** | GPS watches, cycling computers, Garmin, Komoot, Strava |
| **KML (`.kml`)** | Google Earth and Google My Maps |
| **GeoJSON (`.geojson`)** | Standard `LineString` and `Point` feature collections |
| **CSV (`.csv`)** | Latitude/longitude columns with optional timestamps |
| **Manual Builder** | Search and connect cities by car, train, plane, or bike |

| Export Format | Specs |
| --- | --- |
| **Vertical (`9:16`)** | Instagram Reels, YouTube Shorts, TikTok, WhatsApp Status |
| **Square (`1:1`)** | Social feeds and carousels |
| **Wide (`16:9`)** | YouTube and desktop presentations |
| **Poster (`.png`)** | High-resolution summary frame |
| **Project (`.json`)** | Save and reload edits, custom trips, and styling |

---

## Getting Started

### Prerequisites
- [Node.js](https://nodejs.org/) 18.18+ (20+ recommended)
- npm (bundled with Node.js)

### Local Development

```bash
# Clone the repository
git clone https://github.com/omkarspace/pathfilm.git
cd pathfilm

# Install dependencies
npm install

# Start the development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

> **Windows PowerShell note:** If ExecutionPolicy blocks `npm.ps1`, run commands using `npm.cmd` and `npx.cmd`.

### Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start Next.js development server |
| `npm run dev:turbo` | Start dev server with Turbopack |
| `npm run build` | Build production bundle |
| `npm run start` | Start production server |
| `npm run typecheck` | Run TypeScript type check (`tsc --noEmit`) |
| `npm run lint` | Run ESLint |

### Environment Variables

Optional. Set `NEXT_PUBLIC_SITE_URL` in your deployment environment so canonical links, `sitemap.xml`, `robots.txt`, and JSON-LD point to your live domain:

```env
NEXT_PUBLIC_SITE_URL=https://yourdomain.com
```

Defaults to `https://pathfilm.app` if omitted.

---

## Project Structure

```text
src/
├── app/
│   ├── layout.tsx                      # Root metadata & WebSite/SoftwareApplication JSON-LD
│   ├── page.tsx                        # Main entry (Landing Page / Studio Console)
│   ├── icon.svg                        # Pathfilm app icon & favicon
│   ├── opengraph-image.tsx             # Dynamic 1200x630 OG/Twitter share card
│   ├── robots.ts                       # Search & AI crawler rules
│   ├── sitemap.ts                      # Dynamic sitemap.xml
│   ├── manifest.ts                     # Web app manifest
│   ├── how-to-export-google-timeline/  # Android/iPhone guide (HowTo schema)
│   ├── google-timeline-to-video/       # Timeline-to-video landing page
│   ├── gpx-to-video/                   # GPX/KML/GeoJSON/CSV landing page
│   └── travel-map-animator/            # Client-side vs cloud comparison page
├── components/
│   ├── LandingPage.tsx                 # Editorial hero, live preview, dropzone, FAQ
│   ├── PathfilmLogo.tsx                # Widescreen cinema-frame + route path logo
│   ├── SeoPageShell.tsx                # Shared layout for SEO/guide pages
│   ├── StudioApp.tsx                   # Switches between Landing & Studio Console
│   ├── StudioHeader.tsx                # Three-zone toolbar (title, format, undo/redo, export)
│   ├── StudioStage.tsx                 # Live Canvas 2D stage & playback deck
│   ├── StudioInspector.tsx             # Desktop sidebar & mobile expandable panel
│   ├── inspector/                      # DatesTab (Journey), StyleTab (Look), TripsTab (Places)
│   ├── Modals.tsx                      # Export, city picker, highlights, shortcuts, guide
│   └── ui/                             # Reusable UI primitives
├── context/StudioContext.tsx           # App state, undo/redo, timeline & export actions
└── lib/
    ├── site.ts                         # Site URL, repo link, metadata & shared FAQ items
    ├── parser.ts                       # JSON, GPX, KML, GeoJSON & CSV parsers
    ├── pipeline.ts                     # Trip segmentation, simplification, stats & scheduling
    ├── renderer.ts                     # Canvas 2D map, path & ending poster renderer
    ├── tileManager.ts                  # Cached keyless tile loader with cross-fade
    ├── exporter.ts                     # Browser video export pipeline
    ├── geo.ts                          # Distance, projection & great-circle helpers
    ├── datasets.ts                     # Built-in sample journeys
    └── constants.ts                    # Map providers, palettes, moods & defaults
public/
├── logo.svg                            # Full horizontal lockup
├── logo-icon.svg                       # Rounded-square app icon
└── llms.txt                            # Structured Markdown summary for AI crawlers
```

---

## Keyboard Shortcuts

| Shortcut | Action |
| --- | --- |
| `Space` | Play / Pause |
| `←` / `→` | Seek backward / forward |
| `[` / `]` | Jump to previous / next trip |
| `R` | Restart playback |
| `P` | Save summary poster PNG |
| `F` | Toggle full preview |
| `Ctrl/Cmd + Z` | Undo |
| `Ctrl/Cmd + Shift + Z` | Redo |
| `?` | Open keyboard shortcuts |

---

## Privacy

Pathfilm has **no backend database, no file upload endpoint, and no required login**. All uploaded files are parsed and rendered locally in browser memory.

---

## Contributing

Contributions, bug reports, and feature ideas are welcome!

1. Fork the repository
2. Create a feature branch (`git checkout -b feat/my-feature`)
3. Run checks before opening a PR:
   ```bash
   npm run typecheck
   npm run build
   ```
4. Commit your changes (`git commit -m "feat: describe your change"`)
5. Push to your branch and open a Pull Request

---

## License

Licensed under the [MIT License](./LICENSE).
