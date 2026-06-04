'use client'

import * as Sentry from '@sentry/nextjs'
import { useEffect } from 'react'

export default function GlobalError({ error }: { error: Error & { digest?: string } }) {
  useEffect(() => {
    Sentry.captureException(error)
  }, [error])

  return (
    <html>
      <body
        style={{
          display: 'grid',
          placeItems: 'center',
          minHeight: '100dvh',
          background: '#FAF6EE',
          color: '#15302B',
          fontFamily: 'system-ui, sans-serif',
        }}
      >
        <div style={{ textAlign: 'center', padding: 24 }}>
          <p style={{ fontSize: 32 }}>🐾</p>
          <h1 style={{ fontSize: 20, fontWeight: 600 }}>Something went wrong</h1>
          <p style={{ color: '#5C5448', marginTop: 8 }}>Please refresh the page and try again.</p>
        </div>
      </body>
    </html>
  )
}
