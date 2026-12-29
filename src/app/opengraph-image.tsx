import { ImageResponse } from 'next/og';

export const runtime = 'edge';
export const alt = 'Pathfilm — Turn your trips into a short film';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '68px 76px',
          background:
            'radial-gradient(circle at 82% 20%, rgba(249,115,22,0.22) 0%, rgba(17,24,39,0) 45%), radial-gradient(circle at 18% 85%, rgba(99,102,241,0.20) 0%, rgba(17,24,39,0) 45%), #090d14',
          color: '#ffffff',
          fontFamily: 'system-ui, -apple-system, sans-serif',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <div
            style={{
              width: '52px',
              height: '52px',
              borderRadius: '12px',
              background: '#ffffff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <svg width="46" height="46" viewBox="0 0 64 64" fill="none">
              <path
                d="M 14 49.3 V 16 A 10 10 0 0 1 24 6 H 50 A 5 5 0 0 1 55 11 V 31 A 5 5 0 0 1 50 36 H 21 C 21 27.5 26 24.5 33.5 24.5 C 40.5 24.5 43.5 21 46 15.5"
                fill="none"
                stroke="#121826"
                strokeWidth="3.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <circle
                cx="14"
                cy="53.5"
                r="4.2"
                fill="none"
                stroke="#121826"
                strokeWidth="3.2"
              />
              <circle cx="46" cy="15.5" r="4.8" fill="#F95633" />
            </svg>
          </div>
          <span
            style={{
              fontSize: '30px',
              fontWeight: 700,
              letterSpacing: '-0.025em',
            }}
          >
            Pathfilm
          </span>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <div style={{ display: 'flex', gap: '6px' }}>
            <div style={{ width: '48px', height: '5px', background: '#f97316' }} />
            <div style={{ width: '48px', height: '5px', background: '#ec4899' }} />
            <div style={{ width: '48px', height: '5px', background: '#38bdf8' }} />
          </div>
          <div
            style={{
              fontSize: '68px',
              fontWeight: 700,
              lineHeight: 1.04,
              letterSpacing: '-0.04em',
              maxWidth: '900px',
            }}
          >
            Turn your trips into a short film.
          </div>
          <div
            style={{
              fontSize: '26px',
              color: 'rgba(255,255,255,0.68)',
              maxWidth: '820px',
              lineHeight: 1.4,
            }}
          >
            Google Maps Timeline, GPX, KML, GeoJSON, and CSV to animated map
            videos. Private in your browser.
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            borderTop: '1px solid rgba(255,255,255,0.16)',
            paddingTop: '24px',
            fontSize: '20px',
            color: 'rgba(255,255,255,0.62)',
          }}
        >
          <span>100% Client-Side · No Account · Free</span>
          <span>9:16 · 1:1 · 16:9</span>
        </div>
      </div>
    ),
    size
  );
}
