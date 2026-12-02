import { ImageResponse } from 'next/og';

// Default share preview (WhatsApp, LinkedIn, Facebook, X) for every page that has no image of its own.
export const alt = 'RAKVIH Digital, creative academy and podcast studio in Bengaluru';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default function Image() {
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: '64px 72px', color: '#fff', fontFamily: 'sans-serif',
        background: 'radial-gradient(circle at 85% 10%, #3a1f8a 0%, transparent 45%), radial-gradient(circle at 10% 100%, #0e3d66 0%, transparent 45%), #05040d' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, fontSize: 30, fontWeight: 700, letterSpacing: 6 }}>
          <div style={{ width: 18, height: 18, borderRadius: 9, background: '#3ad6ff', boxShadow: '0 0 24px #3ad6ff' }} />
          RAKVIH DIGITAL
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div style={{ fontSize: 76, fontWeight: 800, lineHeight: 1.04, letterSpacing: -2 }}>Video Editing Course</div>
          <div style={{ fontSize: 76, fontWeight: 800, lineHeight: 1.04, letterSpacing: -2, color: '#a98bff' }}>&amp; Podcast Studio in Bengaluru</div>
          <div style={{ fontSize: 30, color: '#c9c4e6' }}>45-day training with a live project · Professional podcast studio · Production</div>
        </div>
        <div style={{ display: 'flex', height: 8, width: 260, borderRadius: 4, background: 'linear-gradient(90deg, #7b39fc, #3a8bff)' }} />
      </div>
    ),
    size,
  );
}
