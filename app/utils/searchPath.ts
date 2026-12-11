import type { LocationQuery, LocationQueryRaw } from 'vue-router'
import type { SearchServiceId } from '@/types/search'
import { normalizeSearchService } from '@/utils/searchServices'

/*
 * The search's URLs: the list's type and curriculum in the path, the other filters in the query.
 *
 *   /search/past-papers/cambridge/igcse/0625-physics/2024-may-june?variant=7815
 *
 * - The path is `/search/{type}/{board}/{level}/{subject}`, by the slugs of the board, level and subject, and for papers of
 *   one subject `/{year}` or `/{year}-{session}`: the lists people search for ("0625 physics may june 2024").
 * - The other filters stay in the query under readable names (year, session, resource, variant, topic, q...).
 * - The page itself works with the filters' ids as before (`section`, `base`, `lesson`, `edu_year`...: the search API's
 *   own names, the "internal" query): `useSearchRoute` resolves a URL to them and back.
 *
 * Until 2026-12-04 the URL was the internal query itself (`/search?type=paper&section=6627&base=22&lesson=6410`); every
 * such URL redirects (301) to its new one, see middleware/search-url.ts.
 */

/** The list `/search` opens on when the URL names nothing: `/search` redirects to `/search/exam`. */
export const DEFAULT_SEARCH_PAGE_SERVICE: SearchServiceId = 'quizhub'

/** The URL segment of each search service (QuizHub's lists are exams). */
export const SEARCH_PATH_SEGMENTS: Record<SearchServiceId, string> = {
  'paper': 'past-papers',
  'study-materials': 'study-materials',
  'quizhub': 'exam',
  'tutorial': 'tutorial',
  'teacher': 'teacher',
}

export const pastPapersSearchPath = `/search/${SEARCH_PATH_SEGMENTS.paper}`

const SERVICE_BY_SEGMENT: Record<string, SearchServiceId> = {
  ...Object.fromEntries(Object.entries(SEARCH_PATH_SEGMENTS).map(([service, segment]) => [segment, service])),
  paper: 'paper',
}

export const redirectLegacyPastPapersPath = (path: string) =>
  path.replace(/^\/search\/paper(?=\/|$)/i, pastPapersSearchPath)

export const searchServiceOfSegment = (segment: string | undefined): SearchServiceId | undefined =>
  segment ? SERVICE_BY_SEGMENT[segment.toLowerCase()] : undefined

/**
 * A session's URL name by the month the papers store (`EduMonth`): the words people search with ("may june 2024"). Boards
 * store one month per session (Cambridge 3, 6 and 11; Edexcel and AQA mostly 1, 6 and 11). The backend's sitemap uses the
 * same names (SearchSiteMapHandler): change both together.
 */
export const SEARCH_SESSION_SLUGS: Record<number, string> = {
  1: 'january',
  2: 'february',
  3: 'feb-march',
  4: 'april',
  5: 'may',
  6: 'may-june',
  7: 'july',
  8: 'august',
  9: 'september',
  10: 'october',
  11: 'oct-nov',
  12: 'december',
}

const MONTH_BY_SESSION = Object.fromEntries(Object.entries(SEARCH_SESSION_SLUGS).map(([month, slug]) => [slug, Number(month)])) as Record<string, number>

/** A session's month from its URL name or number; undefined when it is neither. */
export const searchSessionMonth = (value: unknown): number | undefined => {
  const text = String(value ?? '').trim().toLowerCase()
  if (MONTH_BY_SESSION[text]) return MONTH_BY_SESSION[text]
  const month = Number(text)
  return Number.isInteger(month) && month >= 1 && month <= 12 ? month : undefined
}

const YEAR = /^(\d{4})$/
const YEAR_SESSION = /^(\d{4})-([a-z-]+)$/

/** The internal query keys with another name in the URL. */
const URL_KEY_BY_INTERNAL: Record<string, string> = {
  edu_year: 'year',
  edu_month: 'session',
  test_type: 'resource',
  exam_type: 'exam-type',
  content_type: 'content-type',
  title: 'q',
}
const INTERNAL_KEY_BY_URL = Object.fromEntries(Object.entries(URL_KEY_BY_INTERNAL).map(([internal, url]) => [url, internal]))

/** The curriculum keys: in the path, never in the URL's query. */
const PATH_KEYS = ['type', 'section', 'base', 'lesson'] as const

/** Leftovers that never mean anything: earlier pages wrote them (`state=null`, `course=0`) or the API reads them. */
const DROPPED_KEYS = new Set(['state', 'course', 'perpage', 'noTypesStats', 'is_paper', 'nc'])

/** Values that mean "no filter". */
const EMPTY_VALUES = new Set(['', 'null', 'undefined', '0'])

type Query = LocationQuery | LocationQueryRaw

const firstValue = (value: Query[string]): string => {
  const raw = Array.isArray(value) ? value[0] : value
  return String(raw ?? '').trim()
}

const hasValue = (value: string) => !EMPTY_VALUES.has(value)

/** The board, level and subject of a search URL, by slug or by id. */
export interface SearchCurriculum<T> {
  board?: T
  level?: T
  subject?: T
}

/** A search URL read without any lookup: the slugs to resolve and the rest of the filters, by their internal names. */
export interface ParsedSearchUrl {
  service: SearchServiceId
  /** The board, level and subject slugs of the path. */
  slugs: SearchCurriculum<string>
  /** The board, level and subject ids of an old URL's query (`section`, `base`, `lesson`). */
  ids: SearchCurriculum<string>
  /** Every other filter, by its internal name (`edu_year`, `edu_month`, `test_type`, `title`, `page`...). */
  query: Record<string, string>
  /** Path segments that are neither a known type nor a curriculum slug nor a year: the URL is not a search page. */
  unknown: string[]
}

/**
 * Reads a search URL: its path (`/search/{type}/{board}/{level}/{subject}/{year[-session]}`) and query, old names and new.
 * An old URL's `type=` reads as that type; without one, the papers, or the exams when the URL names nothing at all.
 */
export const parseSearchUrl = (path: string, query: Query): ParsedSearchUrl => {
  const segments = path.split('/').filter(Boolean).slice(1).map(t => decodeURIComponent(t).toLowerCase())
  const parsed: ParsedSearchUrl = { service: 'paper', slugs: {}, ids: {}, query: {}, unknown: [] }

  // The query: new names and old, internal names for the page.
  for (const [key, raw] of Object.entries(query)) {
    const value = firstValue(raw)
    if (DROPPED_KEYS.has(key) || !hasValue(value)) continue
    if (key === 'section') parsed.ids.board = value
    else if (key === 'base') parsed.ids.level = value
    else if (key === 'lesson') parsed.ids.subject = value
    else if (key === 'type') parsed.service = normalizeSearchService(value)
    else parsed.query[INTERNAL_KEY_BY_URL[key] ?? key] = value
  }

  // The path: a type, then up to three slugs, then a year (only after a subject: a subject's slug may be four digits too).
  const pathService = searchServiceOfSegment(segments[0])
  if (pathService) {
    parsed.service = pathService
    segments.shift()
  }

  const last = segments.at(-1)
  const yearMatch = last ? last.match(YEAR) ?? last.match(YEAR_SESSION) : null
  if (yearMatch && segments.length === 4) {
    segments.pop()
    parsed.query.edu_year = yearMatch[1]!
    const month = searchSessionMonth(yearMatch[2])
    if (yearMatch[2] && !month) parsed.unknown.push(last!)
    if (month) parsed.query.edu_month = String(month)
  }

  const [board, level, subject, ...rest] = segments
  if (board) parsed.slugs.board = board
  if (level) parsed.slugs.level = level
  if (subject) parsed.slugs.subject = subject
  parsed.unknown.push(...rest)

  // The bare search page, with no type, curriculum or filter at all, opens on the exams (Exam Hub, since 2026-12-04). An
  // old link with filters but no type keeps reading as papers, which it always meant.
  const typed = Boolean(pathService) || Object.prototype.hasOwnProperty.call(query, 'type')
  if (!typed && !segments.length && !Object.keys(parsed.ids).length && !Object.keys(parsed.query).length) parsed.service = DEFAULT_SEARCH_PAGE_SERVICE

  // A session by its URL name.
  if (parsed.query.edu_month) {
    const month = searchSessionMonth(parsed.query.edu_month)
    if (month) parsed.query.edu_month = String(month)
    else delete parsed.query.edu_month
  }

  return parsed
}

/**
 * A search page's URL: the type and the board's, level's and subject's slugs in the path, the year and session too for
 * papers of one subject, every other filter in the query under its URL name, in a fixed order. `query` is the internal
 * query; its curriculum keys (`type`, `section`, `base`, `lesson`) are ignored: the slugs say them.
 */
export const buildSearchUrl = (service: SearchServiceId, slugs: SearchCurriculum<string>, query: Query): { path: string, query: Record<string, string> } => {
  const segments = ['search', SEARCH_PATH_SEGMENTS[service]]
  const rest: Record<string, string> = {}
  for (const [key, raw] of Object.entries(query)) {
    const value = firstValue(raw)
    if ((PATH_KEYS as readonly string[]).includes(key) || DROPPED_KEYS.has(key) || !hasValue(value)) continue
    rest[key] = value
  }

  if (slugs.board) {
    segments.push(slugs.board)
    if (slugs.level) {
      segments.push(slugs.level)
      if (slugs.subject) segments.push(slugs.subject)
    }
  }

  // A year (and its session) of one subject's papers is a page of its own.
  const year = rest.edu_year?.match(YEAR)?.[1]
  if (service === 'paper' && slugs.board && slugs.level && slugs.subject && year) {
    const session = rest.edu_month ? SEARCH_SESSION_SLUGS[Number(rest.edu_month)] : undefined
    segments.push(session ? `${year}-${session}` : year)
    delete rest.edu_year
    if (session) delete rest.edu_month
  }

  if (rest.edu_month) {
    const session = SEARCH_SESSION_SLUGS[Number(rest.edu_month)]
    if (session) rest.edu_month = session
    else delete rest.edu_month
  }
  if (rest.page === '1') delete rest.page

  const urlQuery: Record<string, string> = {}
  for (const key of Object.keys(rest).sort((a, b) => queryRank(a) - queryRank(b) || a.localeCompare(b))) {
    urlQuery[URL_KEY_BY_INTERNAL[key] ?? key] = rest[key]!
  }

  return { path: `/${segments.join('/')}`, query: urlQuery }
}

// The order of the query's filters: the curriculum's narrowing first, the page last.
const QUERY_ORDER = ['edu_year', 'edu_month', 'test_type', 'variant', 'topic', 'exam_type', 'content_type', 'title', 'page']
const queryRank = (key: string) => {
  const rank = QUERY_ORDER.indexOf(key)
  return rank === -1 ? QUERY_ORDER.length : rank
}

/** Whether a path is the search page's. */
export const isSearchPath = (path: string) => path === '/search' || path.startsWith('/search/')

/** Two queries with the same values (keys in any order). */
export const sameQuery = (a: Query, b: Query) => {
  const keys = new Set([...Object.keys(a), ...Object.keys(b)])
  return [...keys].every(key => firstValue(a[key]) === firstValue(b[key]) && (a[key] === undefined) === (b[key] === undefined))
}
