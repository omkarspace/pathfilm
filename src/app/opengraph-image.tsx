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
            <svg width="52" height="52" viewBox="0 0 64 64" fill="none">
              <rect x="2" y="2" width="60" height="60" rx="15" fill="#0B0D12" />
              <rect x="2.5" y="2.5" width="59" height="59" rx="14.5" stroke="#FFFFFF" strokeOpacity="0.12" />
              <g fill="#F8FAFC" fillOpacity="0.38">
                <rect x="14" y="9" width="6" height="3" rx="1.5" />
                <rect x="24" y="9" width="6" height="3" rx="1.5" />
                <rect x="34" y="9" width="6" height="3" rx="1.5" />
                <rect x="44" y="9" width="6" height="3" rx="1.5" />
                <rect x="14" y="52" width="6" height="3" rx="1.5" />
                <rect x="24" y="52" width="6" height="3" rx="1.5" />
                <rect x="34" y="52" width="6" height="3" rx="1.5" />
                <rect x="44" y="52" width="6" height="3" rx="1.5" />
              </g>
              <rect x="11" y="16" width="42" height="32" rx="4.5" stroke="#F8FAFC" strokeWidth="2.75" />
              <path d="M 19 40 Q 28 21 45 24" stroke="#F8FAFC" strokeOpacity="0.28" strokeWidth="1.5" strokeDasharray="2.2 2.6" strokeLinecap="round" />
              <path d="M 19 40 C 32 40 32 24 45 24" stroke="#FF5A36" strokeWidth="3.25" strokeLinecap="round" />
              <circle cx="19" cy="40" r="2.75" fill="#0B0D12" stroke="#FB923C" strokeWidth="2.25" />
              <circle cx="45" cy="24" r="6" fill="#FF5A36" fillOpacity="0.24" />
              <circle cx="45" cy="24" r="3.25" fill="#FF5A36" />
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
