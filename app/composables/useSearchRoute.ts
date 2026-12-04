import type { NuxtApp } from '#app'
import type { LocationQuery, LocationQueryRaw } from 'vue-router'
import type { CurriculumPublicItemDTO } from '@/types'
import type { SearchQuery, SearchServiceId } from '@/types/search'
import type { SearchCurriculum } from '@/utils/searchPath'
import { buildSearchUrl, isSearchPath, parseSearchUrl, sameQuery } from '@/utils/searchPath'
import { normalizeSearchService } from '@/utils/searchServices'

/*
 * The search page's URL and its filters (see utils/searchPath.ts). The page and its filters work with ids (`section`,
 * `base`, `lesson`: the boards', levels' and subjects' lookup ids); the URL names them by slug. A URL is resolved once per
 * navigation (middleware/search-url.ts) into the search state, which the page reads instead of the route's query.
 */

/** The search page's filters, resolved from its URL. */
export interface SearchRouteState {
  /** The filters by their internal names: what the page and the search API work with. */
  query: SearchQuery
  /** The page's canonical path: its type, curriculum and year, without the query. */
  path: string
}

export const useSearchState = () => useState<SearchRouteState | null>('search-route', () => null)

/**
 * The query a page's filters read: the search's resolved filters on the search page, the route's own query elsewhere
 * (the other pages with filters, a leaderboard and the admin's locations, keep their URLs as they are).
 */
export const useSearchQuery = () => {
  const route = useRoute()
  const state = useSearchState()
  return computed<SearchQuery>(() => (isSearchPath(route.path) && state.value ? state.value.query : route.query))
}

// A level's or subject's list, by today's lookup id of its parent: the same for everyone, so kept for a few minutes and
// shared (the server's renders too). The backend caches them as well.
const LIST_MS = 5 * 60 * 1000
const lists = new Map<string, { at: number, request: Promise<CurriculumPublicItemDTO[] | null> }>()

// The API calls need the Nuxt context, which an await loses (in a middleware, an event handler): each runs inside it.
const childrenOf = (nuxtApp: NuxtApp, type: 'base' | 'lesson', parent: string | number) => {
  const key = `${type}:${parent}`
  const kept = lists.get(key)
  if (kept && Date.now() - kept.at < LIST_MS) return kept.request
  const request = nuxtApp.runWithContext(() => curriculumGet<CurriculumPublicItemDTO[]>('types', { type, parent: String(parent) }))
  lists.set(key, { at: Date.now(), request })
  // A failed answer isn't kept.
  void request.then((items) => {
    if (!items) lists.delete(key)
  })
  return request
}

const byLegacyId = (items: CurriculumPublicItemDTO[] | null | undefined, id: string | undefined) =>
  id ? items?.find(t => t.legacyId && String(t.legacyId) === id) : undefined
// By the current slug, else by one it had before (the URL then redirects to the current one). A current slug wins.
const bySlug = (items: CurriculumPublicItemDTO[] | null | undefined, slug: string | undefined) =>
  slug ? items?.find(t => t.slug?.toLowerCase() === slug) ?? items?.find(t => t.previousSlugs?.some(old => old.toLowerCase() === slug)) : undefined

/**
 * The board, level and subject of a search, by both their lookup ids and slugs; each from the slug when the URL has one,
 * else from the id (an old URL's). What isn't found ends the chain: a level is looked up only under a found board.
 * Null when the curriculum model doesn't answer (its switch off, an error): the URL can't be resolved then.
 */
const resolveCurriculum = async (nuxtApp: NuxtApp, slugs: SearchCurriculum<string>, ids: SearchCurriculum<string>) => {
  const boards = await nuxtApp.runWithContext(() => loadBoards())
  if (!boards) return null
  const ids_: SearchCurriculum<string> = {}
  const slugs_: SearchCurriculum<string> = {}

  const board = slugs.board ? bySlug(boards, slugs.board) : byLegacyId(boards, ids.board)
  if (!board?.legacyId || !board.slug) return { ids: ids_, slugs: slugs_ }
  ids_.board = String(board.legacyId)
  slugs_.board = board.slug

  if (!slugs.level && !ids.level) return { ids: ids_, slugs: slugs_ }
  const levels = await childrenOf(nuxtApp, 'base', board.legacyId)
  if (!levels) return null
  const level = slugs.level ? bySlug(levels, slugs.level) : byLegacyId(levels, ids.level)
  if (!level?.legacyId || !level.slug) return { ids: ids_, slugs: slugs_ }
  ids_.level = String(level.legacyId)
  slugs_.level = level.slug

  if (!slugs.subject && !ids.subject) return { ids: ids_, slugs: slugs_ }
  const subjects = await childrenOf(nuxtApp, 'lesson', level.legacyId)
  if (!subjects) return null
  const subject = slugs.subject ? bySlug(subjects, slugs.subject) : byLegacyId(subjects, ids.subject)
  if (!subject?.legacyId || !subject.slug) return { ids: ids_, slugs: slugs_ }
  ids_.subject = String(subject.legacyId)
  slugs_.subject = subject.slug

  return { ids: ids_, slugs: slugs_ }
}

const internalQuery = (service: SearchServiceId, ids: SearchCurriculum<string>, rest: Record<string, string>): SearchQuery => ({
  type: service,
  ...(ids.board ? { section: ids.board } : {}),
  ...(ids.level ? { base: ids.level } : {}),
  ...(ids.subject ? { lesson: ids.subject } : {}),
  ...rest,
})

/** A resolved search URL: the page's filters, and the URL it should be at (the same one, or the one to redirect to). */
export interface ResolvedSearchRoute {
  state: SearchRouteState
  location: { path: string, query: Record<string, string> }
  /** Whether the URL asked for is that one; a 301 to `location` otherwise. */
  isCanonicalUrl: boolean
}

/**
 * Resolves a search URL, new or old (`/search?type=test&section=6627&state=null`), to the page's filters and its one URL.
 * Null when the curriculum model can't answer: the page then reads the URL's query as it is, and nothing redirects.
 * Call it in the Nuxt context.
 */
export const resolveSearchRoute = async (path: string, query: LocationQuery): Promise<ResolvedSearchRoute | null> => {
  const nuxtApp = useNuxtApp()
  const parsed = parseSearchUrl(path, query)
  const curriculum = await resolveCurriculum(nuxtApp, parsed.slugs, parsed.ids)
  if (!curriculum) return null

  const internal = internalQuery(parsed.service, curriculum.ids, parsed.query)
  const location = buildSearchUrl(parsed.service, curriculum.slugs, internal)
  const canonical = buildSearchUrl(parsed.service, curriculum.slugs, {
    edu_year: parsed.query.edu_year ?? '',
    edu_month: parsed.query.edu_month ?? '',
  })
  return {
    state: { query: internal, path: canonical.path },
    location,
    isCanonicalUrl: location.path === path && sameQuery(location.query, query),
  }
}

/** An old-style search URL by the filters' ids: what a link falls back to until its own URL is known (it redirects). */
const legacySearchUrl = (query: LocationQueryRaw) => {
  const params = new URLSearchParams(Object.entries(query).flatMap(([key, value]) => (value === undefined || value === null || value === '' ? [] : [[key, String(value)]])))
  return `/search?${params}`
}

/**
 * The URL of a search by its filters' ids (the internal query: `type`, `section`, `base`, `lesson`, `edu_year`...), for a
 * link or a navigation. The old-style URL when the curriculum model can't answer (it redirects once it can). Pass the Nuxt
 * app when calling it outside the Nuxt context (after an await, in an event handler).
 */
export const searchUrlOf = async (query: LocationQueryRaw, nuxtApp: NuxtApp = useNuxtApp()): Promise<string> => {
  const service = normalizeSearchService(query.type as string | undefined)
  const pick = (key: string) => {
    const value = query[key]
    const first = Array.isArray(value) ? value[0] : value
    return first === undefined || first === null || first === '' ? undefined : String(first)
  }
  const curriculum = await resolveCurriculum(nuxtApp, {}, { board: pick('section'), level: pick('base'), subject: pick('lesson') })
  if (!curriculum) return legacySearchUrl(query)
  return urlOf(buildSearchUrl(service, curriculum.slugs, query))
}

const urlOf = (location: { path: string, query: Record<string, string> }) => {
  const search = new URLSearchParams(location.query).toString()
  return search ? `${location.path}?${search}` : location.path
}

// Resolved URLs by their filters, shared by every link built in the browser (useSearchHref): each is looked up once.
const hrefs = shallowReactive(new Map<string, string>())
const hrefKey = (query: LocationQueryRaw) => JSON.stringify(Object.entries(query)
  .filter(([, value]) => value !== undefined && value !== null && value !== '')
  .map(([key, value]) => [key, String(value)])
  .sort(([a], [b]) => String(a).localeCompare(String(b))))

/**
 * The URL of a search by its filters' ids, for a link built from what the visitor picks (the home page's board and level,
 * a form). Without a board, level or subject it is known at once; with them, the old-style URL (which redirects) until the
 * slugs are looked up in the browser, then the link updates. For links in a server-rendered page use `useSearchLinks`.
 */
export const useSearchHref = () => {
  const nuxtApp = useNuxtApp()
  return (query: LocationQueryRaw): string => {
    if (!query.section && !query.base && !query.lesson) return urlOf(buildSearchUrl(normalizeSearchService(query.type as string | undefined), {}, query))
    const key = hrefKey(query)
    const known = hrefs.get(key)
    if (known) return known
    if (import.meta.client) {
      void searchUrlOf(query, nuxtApp).then(url => hrefs.set(key, url))
    }
    return legacySearchUrl(query)
  }
}

/**
 * Reading and writing the filters' query, for a page with filters (useFilterController): on the search page they are the
 * search's resolved filters and a change goes to the change's own URL; elsewhere the route's query, as before.
 */
export const useFilterQuery = () => {
  const route = useRoute()
  const router = useRouter()
  const nuxtApp = useNuxtApp()
  const query = useSearchQuery()
  const onSearch = () => isSearchPath(route.path)

  const replace = async (next: SearchQuery) => {
    if (!onSearch()) return router.replace({ query: next })
    return router.replace(await searchUrlOf(next, nuxtApp))
  }

  return { query, replace }
}

/**
 * Links to search lists by the filters' ids (a detail page's board, level and subject), worked out in the server's render
 * so the HTML links each list's own URL, not one that redirects. `source` names each link; an empty one is left out.
 */
export const useSearchLinks = <K extends string>(source: () => Partial<Record<K, LocationQueryRaw | null | undefined>>) => {
  const nuxtApp = useNuxtApp()
  const queries = computed(source)
  const key = computed(() => `search-links-${JSON.stringify(queries.value)}`)
  const resolved = useAsyncData(
    () => key.value,
    async () => {
      const entries = await Promise.all(Object.entries(queries.value)
        .filter((entry): entry is [string, LocationQueryRaw] => Boolean(entry[1]))
        .map(async ([name, query]) => [name, await searchUrlOf(query, nuxtApp)] as const))
      return Object.fromEntries(entries) as Partial<Record<K, string>>
    },
    { watch: [key], default: () => ({}) as Partial<Record<K, string>> },
  )
  const links = computed(() => {
    const out: Partial<Record<K, string>> = {}
    for (const [name, query] of Object.entries(queries.value) as [K, LocationQueryRaw | null | undefined][]) {
      if (query) out[name] = resolved.data.value?.[name] ?? legacySearchUrl(query)
    }
    return out
  })
  return { links, ready: resolved }
}

/** A detail page's board, level and subject lists of its own type (`useSearchLinks`): `board`, `level` and `subject`. */
export const useContentSearchLinks = (type: SearchServiceId, content: () => { section?: unknown, base?: unknown, lesson?: unknown } | null | undefined) =>
  useSearchLinks<'board' | 'level' | 'subject'>(() => {
    const value = content()
    const id = (part: unknown) => (part && String(part) !== '0' ? String(part) : undefined)
    const section = id(value?.section)
    if (!section) return {}
    const board = { type, section }
    const base = id(value?.base)
    const level = base ? { ...board, base } : null
    const lesson = id(value?.lesson)
    return { board, level, subject: level && lesson ? { ...level, lesson } : null }
  })
