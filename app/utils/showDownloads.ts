/**
 * Brings a page's download list into view and flashes it, so the tap always shows something: when the list is already
 * on screen a scroll alone changes nothing, and Clarity counted those taps as dead clicks.
 */
export const showDownloads = (id: string) => {
  if (!import.meta.client) return
  const element = document.getElementById(id)
  if (!element) return
  element.scrollIntoView({ behavior: 'smooth', block: 'center' })
  // The theme's primary as "r,g,b", read off the element: animation keyframes don't take var().
  const primary = getComputedStyle(element).getPropertyValue('--v-theme-primary').trim() || '255,179,0'
  const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  element.animate?.(
    [
      { boxShadow: `inset 0 0 0 0 rgba(${primary}, 0)` },
      { boxShadow: `inset 0 0 0 4px rgba(${primary}, 0.9)` },
      { boxShadow: `inset 0 0 0 0 rgba(${primary}, 0)` },
    ],
    { duration: reduceMotion ? 1 : 1200, iterations: reduceMotion ? 1 : 2, easing: 'ease-in-out' },
  )
}
