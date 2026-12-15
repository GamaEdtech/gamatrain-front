/**
 * Helpers for long stored content HTML (tutorials) shown with `v-html`. Pure string work, so they run in the server
 * render too.
 */

// What MathJax (TeX-MML-AM config) would typeset: TeX delimiters, MathML and AsciiMath backticks.
const MATH_MARKUP = /\$|\\\(|\\\[|<math[\s>]|`/i

/** True when the HTML has something MathJax would typeset; without it there's no reason to load MathJax at all. */
export const hasMathMarkup = (html: string | null | undefined): boolean => !!html && MATH_MARKUP.test(html)

/**
 * Lets the browser load content images only when they come near the screen. The first `eager` images stay as they
 * are (one of them can be the page's largest paint); an image that already sets `loading` is left alone.
 * A tutorial can carry 25+ full-size images, and loading them all at once on mobile slows the first paint.
 */
export const lazyContentImages = (html: string | null | undefined, eager = 2): string => {
  if (!html) return ''
  let seen = 0
  return html.replace(/<img\b[^>]*>/gi, (tag) => {
    seen++
    if (seen <= eager || /\sloading\s*=/i.test(tag)) return tag
    return tag.replace(/^<img\b/i, '<img loading="lazy" decoding="async"')
  })
}
