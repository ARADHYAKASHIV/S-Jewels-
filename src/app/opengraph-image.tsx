import { ImageResponse } from 'next/og';

export const alt = 'S JEWELL — Elegance That Speaks In Silver';
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = 'image/png';

const OBSIDIAN = '#0D0C0B';
const IVORY = '#F4EFE8';
const TERRACOTTA = '#9E6B5D';

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: OBSIDIAN,
          color: IVORY,
          padding: '56px',
          position: 'relative',
          fontFamily: 'serif',
        }}
      >
        <div
          style={{
            width: '100%',
            height: '100%',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            border: '1px solid rgba(158, 107, 93, 0.45)',
            padding: '48px',
          }}
        >
          <div
            style={{
              display: 'flex',
              fontSize: 16,
              letterSpacing: '0.32em',
              textTransform: 'uppercase',
              color: TERRACOTTA,
              fontFamily: 'sans-serif',
              marginBottom: '28px',
            }}
          >
            925 STERLING SILVER · INDIA
          </div>

          <div
            style={{
              display: 'flex',
              fontSize: 88,
              fontWeight: 400,
              letterSpacing: '0.18em',
              color: IVORY,
              lineHeight: 1.05,
              marginBottom: '28px',
            }}
          >
            S JEWELL
          </div>

          <div
            style={{
              display: 'flex',
              width: '140px',
              height: '2px',
              backgroundColor: TERRACOTTA,
              marginBottom: '28px',
            }}
          />

          <div
            style={{
              display: 'flex',
              fontSize: 28,
              fontStyle: 'italic',
              color: IVORY,
              letterSpacing: '0.04em',
              marginBottom: '18px',
            }}
          >
            Elegance That Speaks In Silver
          </div>

          <div
            style={{
              display: 'flex',
              fontSize: 15,
              letterSpacing: '0.18em',
              textTransform: 'uppercase',
              color: 'rgba(244, 239, 232, 0.65)',
              fontFamily: 'sans-serif',
            }}
          >
            Interactive 3D Flagship Storefront
          </div>
        </div>
      </div>
    ),
    {
      ...size,
    }
  );
}
