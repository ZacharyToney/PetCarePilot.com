import { ImageResponse } from 'next/og'

export const alt = 'PetCarePilot — an AI that actually knows your pet'
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          padding: 90,
          background: '#FAF6EE',
          color: '#15302B',
          fontFamily: 'Georgia, serif',
        }}
      >
        <div
          style={{
            fontSize: 26,
            letterSpacing: 6,
            fontFamily: 'sans-serif',
            color: '#1F6F5C',
            marginBottom: 28,
          }}
        >
          PETCAREPILOT
        </div>
        <div style={{ fontSize: 82, fontWeight: 700, lineHeight: 1.04, maxWidth: 960, display: 'flex', flexWrap: 'wrap' }}>
          An AI that actually knows&nbsp;
          <span style={{ color: '#1F6F5C', fontStyle: 'italic' }}>your</span>
          &nbsp;pet.
        </div>
        <div style={{ width: 120, height: 8, background: '#D9853B', borderRadius: 999, margin: '40px 0' }} />
        <div style={{ fontSize: 34, fontFamily: 'sans-serif', color: '#5C5448' }}>
          Instant “is my pet okay?” triage · first check free
        </div>
      </div>
    ),
    { ...size },
  )
}
