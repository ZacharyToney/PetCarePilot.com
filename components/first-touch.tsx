'use client'

import { useEffect } from 'react'

// Captures first-touch campaign context (fbclid + utm_* + landing URL) into a first-party
// cookie the moment someone arrives from an ad, so it's still available when they submit
// their email on /login (the same browser). _fbc/_fbp (Meta) and _ga (GA) are already set as
// cookies by the pixel/GA scripts, so we don't duplicate those here. Renders nothing.
export function FirstTouch() {
  useEffect(() => {
    try {
      if (document.cookie.includes('pcp_attr=')) return // first-touch: don't overwrite
      const q = new URLSearchParams(window.location.search)
      const pick = (k: string) => q.get(k) || undefined
      const data: Record<string, string> = {}
      const fbclid = pick('fbclid')
      if (fbclid) data.fbclid = fbclid
      for (const k of ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term']) {
        const v = pick(k)
        if (v) data[k] = v
      }
      // Only set the cookie if this visit actually carries ad/campaign context.
      if (!Object.keys(data).length) return
      data.landing_url = window.location.href.slice(0, 500)
      const value = encodeURIComponent(JSON.stringify(data))
      const secure = window.location.protocol === 'https:' ? '; Secure' : ''
      document.cookie = `pcp_attr=${value}; Max-Age=${60 * 60 * 24 * 90}; Path=/; SameSite=Lax${secure}`
    } catch {}
  }, [])

  return null
}
