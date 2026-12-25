import type { TutorialVideoDTO } from '@/types'

/**
 * A long tutorial's video series: one short video per part, each shown right after the section its part ends with
 * (`afterHeading`), "watch to review". The content HTML is cut into chunks at those places; a chunk is always whole
 * top-level elements (the content wraps each section in its own boxes), so every chunk is balanced HTML for `v-html`.
 * Pure string work: it runs in the server render too.
 */

export interface ContentChunk {
  html: string
  // The part shown after this chunk, if any.
  video: TutorialVideoDTO | null
}

const VOID_TAGS = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'param', 'source', 'track', 'wbr'])

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: '\'', nbsp: ' ' }

/** A heading's text as the backend keeps it: tags dropped, entities decoded, whitespace collapsed. */
export const headingText = (html: string): string =>
  html
    .replace(/<[^>]*>/g, ' ')
    .replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (entity, code: string) => {
      if (code[0] !== '#') return ENTITIES[code.toLowerCase()] ?? entity
      const n = code[1]?.toLowerCase() === 'x' ? Number.parseInt(code.slice(2), 16) : Number.parseInt(code.slice(1), 10)
      return Number.isFinite(n) ? String.fromCodePoint(n) : entity
    })
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase()

/** Whether the videos are a series (parts), not one single video. */
export const isVideoSeries = (videos: TutorialVideoDTO[] | null | undefined): boolean =>
  !!videos?.some(v => v.part != null)

/**
 * The content cut after each part's section. Parts whose section isn't found (a renamed heading, content that is one
 * big box) come back in `unplaced`, for the page to show below the content.
 */
export const splitContentAtParts = (html: string, videos: TutorialVideoDTO[]): { chunks: ContentChunk[], unplaced: TutorialVideoDTO[] } => {
  const parts = videos.filter(v => v.part != null).sort((a, b) => (a.part ?? 0) - (b.part ?? 0))
  if (!html || !parts.length) return { chunks: [{ html: html ?? '', video: null }], unplaced: parts }

  // Where each top-level element starts, and each heading with the top-level element it sits in.
  const topStarts: number[] = []
  const headings: { text: string, top: number }[] = []
  let depth = 0
  const tag = /<(\/?)([a-z][a-z0-9]*)\b[^>]*?(\/?)>/gi
  for (let m = tag.exec(html); m; m = tag.exec(html)) {
    const [, close, rawName, selfClose] = m
    const name = rawName!.toLowerCase()
    if (!close && depth === 0) topStarts.push(m.index)
    if (!close && /^h[1-6]$/.test(name)) {
      const end = html.toLowerCase().indexOf(`</${name}>`, tag.lastIndex)
      headings.push({ text: headingText(html.slice(tag.lastIndex, end < 0 ? tag.lastIndex : end)), top: topStarts.at(-1) ?? 0 })
    }
    if (VOID_TAGS.has(name) || selfClose) continue
    depth = Math.max(0, depth + (close ? -1 : 1))
  }

  // A part's cut is where the top-level element of the next section begins (the end for the last section). Headings
  // are searched in order from the previous part's, so a repeated heading ("Did you know?") resolves to the right one.
  const cuts: { at: number, video: TutorialVideoDTO }[] = []
  const unplaced: TutorialVideoDTO[] = []
  let from = 0
  let lastCut = 0
  for (const video of parts) {
    const want = headingText(video.afterHeading ?? '')
    const i = want ? headings.findIndex((h, k) => k >= from && h.text === want) : -1
    if (i < 0) {
      unplaced.push(video)
      continue
    }
    const next = headings.slice(i + 1).find(h => h.top > headings[i]!.top)
    const at = next ? next.top : html.length
    if (at <= lastCut) {
      unplaced.push(video)
      continue
    }
    cuts.push({ at, video })
    lastCut = at
    from = i + 1
  }

  const chunks: ContentChunk[] = []
  let start = 0
  for (const cut of cuts) {
    chunks.push({ html: html.slice(start, cut.at), video: cut.video })
    start = cut.at
  }
  if (start < html.length) chunks.push({ html: html.slice(start), video: null })
  return { chunks, unplaced }
}

/** "PT4M10S" -> 250 (seconds); 0 when it can't be read. */
export const isoDurationSeconds = (iso: string | null | undefined): number => {
  const m = /^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/i.exec(iso ?? '')
  return m ? Number(m[1] ?? 0) * 3600 + Number(m[2] ?? 0) * 60 + Number(m[3] ?? 0) : 0
}
