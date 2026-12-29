/**
 * Where a checkout is opened from, sent with the purchase for the admin's purchase funnel (backend
 * docs/business/purchase-funnel.md). Reporting only: nothing here may change a price or block a purchase.
 */
import type { CheckoutSourceDTO } from '@/types'

const STORAGE_KEY = 'gama-visit-source'

type FirstTouch = Pick<CheckoutSourceDTO, 'referrer' | 'utmSource' | 'utmMedium' | 'utmCampaign'>

// Only the referrer's host: its path or query can hold something personal.
const referrerHost = (referrer: string) => {
  try {
    return referrer ? new URL(referrer).host || null : null
  }
  catch {
    return null
  }
}

const readFirstTouch = (): FirstTouch => {
  const query = new URLSearchParams(window.location.search)
  return {
    referrer: referrerHost(document.referrer),
    utmSource: query.get('utm_source'),
    utmMedium: query.get('utm_medium'),
    utmCampaign: query.get('utm_campaign'),
  }
}

/** Keeps how this visit started. Later pages and reloads (sign-in, the return from the payment page) don't replace it. */
export const captureVisitSource = () => {
  try {
    if (!sessionStorage.getItem(STORAGE_KEY)) sessionStorage.setItem(STORAGE_KEY, JSON.stringify(readFirstTouch()))
  }
  catch {
    // sessionStorage can be blocked: checkoutSource then reports what the current page knows.
  }
}

const firstTouch = (): FirstTouch => {
  try {
    const stored = sessionStorage.getItem(STORAGE_KEY)
    if (stored) return JSON.parse(stored) as FirstTouch
  }
  catch {
    // Blocked or damaged: fall through.
  }
  return readFirstTouch()
}

export const visitorDevice = (userAgent: string, maxTouchPoints = 0): CheckoutSourceDTO['device'] => {
  // An iPad says it is a Mac; a touch screen gives it away.
  if (/iPad|Tablet|PlayBook|Silk/i.test(userAgent) || (/Macintosh/.test(userAgent) && maxTouchPoints > 1)) return 'Tablet'
  if (/Android/i.test(userAgent)) return /Mobile/i.test(userAgent) ? 'Mobile' : 'Tablet'
  return /iPhone|iPod|Mobile/i.test(userAgent) ? 'Mobile' : 'Desktop'
}

/** The Play Store app, the installed web app, or a normal browser tab. Browser only. */
export const visitorPlatform = (): CheckoutSourceDTO['platform'] => {
  // First, because the Android app also runs in standalone display mode.
  if (isInsideAndroidApp()) return 'AndroidApp'
  const installed = ['standalone', 'minimal-ui', 'fullscreen'].some(mode => window.matchMedia(`(display-mode: ${mode})`).matches)
    || (navigator as Navigator & { standalone?: boolean }).standalone === true
  return installed ? 'Pwa' : 'Website'
}

const CONTENT_PATH = /^\/(paper|exam|tutorial|post)\/\d+/

// "Compare plans" on a paper leads to the subscription page: the paper is still what brought the visitor there.
const sourcePath = () => {
  const { pathname } = window.location
  if (CONTENT_PATH.test(pathname)) return pathname
  const previous = String(window.history.state?.back ?? '').split(/[?#]/)[0]!
  return CONTENT_PATH.test(previous) ? previous : pathname
}

export const checkoutSource = (): CheckoutSourceDTO | undefined => {
  if (!import.meta.client) return undefined
  try {
    return {
      device: visitorDevice(navigator.userAgent, navigator.maxTouchPoints),
      platform: visitorPlatform(),
      path: sourcePath(),
      ...firstTouch(),
    }
  }
  catch {
    // Reporting must never stop a purchase.
    return undefined
  }
}
