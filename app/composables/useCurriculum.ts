import type {
  ApiResult,
  CurriculumAnswer,
  CurriculumPublicFilterDTO,
  CurriculumPublicItemDTO,
  CurriculumSeoPage,
  CurriculumSeoResultDTO,
} from '@/types'

const BASE = '/api/v2/curriculum'

/**
 * Reads the curriculum model. The backend's `Migration:Routes:Curriculum.Website` is the one switch: an answer is used
 * only when it says `native`, and null otherwise (or on any error), so the caller keeps today's code as the fallback.
 */
// While the switch is off, the answer says so: remembered for a few minutes, so lists don't ask twice each time.
const OFF_FOR_MS = 5 * 60 * 1000
let offUntil = 0

export const curriculumGet = async <T>(path: string, query?: Record<string, string | number | boolean | undefined | null>): Promise<T | null> => {
  if (Date.now() < offUntil) return null
  try {
    const params = Object.fromEntries(Object.entries(query ?? {}).filter(([, value]) => value !== undefined && value !== null && value !== ''))
    const response = await useApiService.get<ApiResult<CurriculumAnswer<T>>>(`${BASE}/${path}`, params as Record<string, string>, { public: true, credentials: 'omit' })
    if (response?.succeeded && response.data && !response.data.native) offUntil = Date.now() + OFF_FOR_MS
    return response?.succeeded && response.data?.native ? response.data.data : null
  }
  catch {
    return null
  }
}

/** The search's page kind per service, for its SEO texts. */
export const CURRICULUM_LIST_PAGES: Record<string, CurriculumSeoPage> = {
  'paper': 'PastPaperList',
  'study-materials': 'StudyMaterialList',
  'quizhub': 'ExamList',
  'tutorial': 'TutorialList',
}

/** The chosen board's filter panel (options and counts) for the search, or null to keep the website's own lists. */
export const useCurriculumPanel = () => {
  const searchQuery = useSearchQuery()
  const key = computed(() => {
    const { section, base, lesson, type } = searchQuery.value
    return section ? `curriculum-panel-${section}-${base ?? ''}-${lesson ?? ''}-${type ?? ''}` : ''
  })
  const request = useAsyncData(
    () => key.value || 'curriculum-panel-none',
    () => key.value
      ? curriculumGet<CurriculumPublicFilterDTO[]>('filters', {
          section: String(searchQuery.value.section),
          base: searchQuery.value.base ? String(searchQuery.value.base) : undefined,
          lesson: searchQuery.value.lesson ? String(searchQuery.value.lesson) : undefined,
          isPaper: searchQuery.value.type !== 'study-materials',
        })
      : Promise.resolve(null),
    { watch: [key], default: () => null },
  )

  const filter = (prefix: string) => request.data.value?.find(t => t.key === prefix || t.key.startsWith(`${prefix}.`)) ?? null
  return { panel: request.data, filter, ready: request }
}

/** The boards of the curriculum model (null while its switch is off), for their names. */
export const useCurriculumBoardList = () => useAsyncData(
  'curriculum-board-list',
  () => curriculumGet<CurriculumPublicItemDTO[]>('boards'),
  { default: () => null },
)

/**
 * The names of the search's chosen board, level and subject, by their ids, from the curriculum model; undefined while its
 * switch is off or the id is unknown. A list's title used to take them from its first result, which named the wrong board
 * once a list brings in another board's content (Edexcel's tutorials, from GAMA, were titled "GAMA Revision notes") and no
 * board at all for a list with no results. Await `ready` before the page's SEO texts are worked out, so the server-rendered
 * page has them.
 */
export const useCurriculumNames = () => {
  const searchQuery = useSearchQuery()
  const { filter, ready: panel } = useCurriculumPanel()
  const boards = useCurriculumBoardList()
  const option = (key: string, id: unknown) => id
    ? filter(key)?.options.find(t => t.value === String(id))?.label?.trim() || undefined
    : undefined
  const names = computed(() => ({
    board: searchQuery.value.section
      ? boards.data.value?.find(t => String(t.legacyId) === String(searchQuery.value.section))?.name?.trim() || undefined
      : undefined,
    level: option('level', searchQuery.value.base),
    subject: option('subject', searchQuery.value.lesson),
  }))
  return { names, ready: Promise.all([panel, boards]) }
}

/** A page's SEO title and description from the backend's templates, or null to keep the page's own. Await `ready` in the
 * page's setup so the texts are in the server-rendered HTML. */
export const useCurriculumSeo = (source: () => { page: CurriculumSeoPage, section?: string | number | null, values: Record<string, string | null | undefined> } | null) => {
  const params = computed(source)
  const key = computed(() => (params.value ? `curriculum-seo-${JSON.stringify(params.value)}` : ''))
  const request = useAsyncData(
    () => key.value || 'curriculum-seo-none',
    () => params.value
      ? curriculumGet<CurriculumSeoResultDTO>('seo', { page: params.value.page, section: params.value.section ?? undefined, ...params.value.values })
      : Promise.resolve(null),
    { watch: [key], default: () => null },
  )
  return { seo: computed(() => (request.data.value?.title ? request.data.value : null)), ready: request }
}

/** A past paper's SEO texts worked out by the backend from the model. */
export const useCurriculumPaperSeo = (paperId: () => string | number | undefined) => {
  const id = computed(paperId)
  const request = useAsyncData(
    () => `curriculum-paper-seo-${id.value ?? 'none'}`,
    () => (id.value ? curriculumGet<CurriculumSeoResultDTO>(`seo/paper/${id.value}`) : Promise.resolve(null)),
    { watch: [id], default: () => null },
  )
  return { seo: computed(() => (request.data.value?.title ? request.data.value : null)), ready: request }
}

/** What a list item's `link_source` means, for its label. */
export const CURRICULUM_LINK_LABELS: Record<string, string> = {
  gama: 'From GAMA',
  otherBoard: 'Same topic, other board',
}

/**
 * A form's list by today's ids (base: a board's levels, lesson: a level's subjects, topic: a subject's topics) from the
 * curriculum model, in the shape of `search/types`, or null to keep reading `search/types`. The ids are the lookup ids,
 * so a form saves the same values as before.
 */
export const curriculumTypeList = async (type: 'base' | 'lesson' | 'topic', parent: string | number | null | undefined) => {
  if (!parent) return null
  const items = await curriculumGet<CurriculumPublicItemDTO[]>('types', { type, parent: String(parent) })
  return items?.map(t => ({
    id: String(t.legacyId),
    title: t.code ? `${t.name} (${t.code})` : t.name ?? '',
    ...(type === 'topic' ? { season: t.isUnit, parent: String(parent) } : {}),
  })) ?? null
}

// Today's search/types parent parameter of each list the model answers.
const TYPE_PARENTS: Record<string, string> = { base: 'section_id', lesson: 'base_id', topic: 'lesson_id' }

// A long board name (Board of Intermediate and Secondary Education, Dhaka) doesn't fit one line of a picker or a filter
// chip: they show its short name (BISE Dhaka) instead, the full name under it. Short names alone stay as they are.
const LONG_BOARD_NAME = 30
const shortTitleOf = (t: CurriculumPublicItemDTO) => (t.name?.length ?? 0) > LONG_BOARD_NAME && t.shortName ? t.shortName : null

// A board's icon name when its logo is one of the site's board images (/images/boards/{icon}.svg), as the boards list gives it.
const iconOf = (logo?: string | null) => logo?.match(/^\/images\/boards\/(.+)\.svg$/)?.[1] ?? ''

// The boards list is the same for everyone, changes rarely (a board added, renamed or given a logo) and nearly every page
// needs it (pickers, search filters, logos, short names): it is read once and shared, never once per component.
// - On the server: one answer shared by every render for a minute, and handed to the browser with the page (useState).
// - In the browser: the page's copy, else the one kept from an earlier visit (localStorage), else one request. A copy older
//   than five minutes is still used at once and refreshed in the background, so a new board shows on the next page.
// - Callers asking at the same time share one request.
// An admin's change to a board clears it (clearBoardsCache), so the admin sees it at once.
const BOARDS_KEY = 'curriculum-boards'
const BOARDS_STORAGE_KEY = 'curriculum-boards-v1'
const BOARDS_SERVER_MS = 60 * 1000
const BOARDS_FRESH_MS = 5 * 60 * 1000
const BOARDS_KEEP_MS = 7 * 24 * 60 * 60 * 1000

type BoardsCopy = { at: number, data: CurriculumPublicItemDTO[] }
let boardsCopy: BoardsCopy | null = null
let boardsRequest: Promise<CurriculumPublicItemDTO[] | null> | null = null

const readStoredBoards = (): BoardsCopy | null => {
  try {
    const stored = JSON.parse(localStorage.getItem(BOARDS_STORAGE_KEY) ?? 'null') as BoardsCopy | null
    return stored && Array.isArray(stored.data) && Date.now() - stored.at < BOARDS_KEEP_MS ? stored : null
  }
  catch {
    return null
  }
}

const requestBoards = () => boardsRequest ??= curriculumGet<CurriculumPublicItemDTO[]>('boards')
  .then((data) => {
    if (data) {
      boardsCopy = { at: Date.now(), data }
      if (import.meta.client) {
        try {
          localStorage.setItem(BOARDS_STORAGE_KEY, JSON.stringify(boardsCopy))
        }
        catch {
          // Storage full or blocked: the copy in memory still serves this visit.
        }
      }
    }
    return data
  })
  .finally(() => {
    boardsRequest = null
  })

// Called synchronously in the Nuxt context (useState), before any await.
export const loadBoards = async (): Promise<CurriculumPublicItemDTO[] | null> => {
  const page = useState<CurriculumPublicItemDTO[] | null>(BOARDS_KEY, () => null)
  if (import.meta.server) {
    if (!boardsCopy || Date.now() - boardsCopy.at > BOARDS_SERVER_MS) await requestBoards()
    page.value = boardsCopy?.data ?? null
    return page.value
  }

  boardsCopy ??= page.value ? { at: Date.now(), data: page.value } : readStoredBoards()
  if (!boardsCopy) return requestBoards()
  if (Date.now() - boardsCopy.at > BOARDS_FRESH_MS) void requestBoards()
  return boardsCopy.data
}

/** Forgets the boards list, so the next reader asks the backend (after an admin changes a board). */
export const clearBoardsCache = () => {
  boardsCopy = null
  if (import.meta.client) {
    try {
      localStorage.removeItem(BOARDS_STORAGE_KEY)
    }
    catch {
      // Nothing kept.
    }
  }
}

/**
 * The boards list (`/api/v2/boards`) from the curriculum model when its switch is on, else null. A board's id is its
 * lookup id, the same as its code, so every list, filter and school form picks boards by the id the rest of the site uses.
 */
const curriculumBoards = async () => {
  const boards = await loadBoards()
  return boards
    ?.filter(t => t.legacyId)
    .map(t => ({ id: t.legacyId as number, code: t.legacyId as number, title: t.name ?? '', shortName: t.shortName || null, shortTitle: shortTitleOf(t), icon: iconOf(t.logo), logoUrl: uploadedLogoUrl(t.logo) })) ?? null
}

/** Whether `curriculumSearchTypes` may answer this request (the boards list or `search/types`), known without awaiting. */
export const isCurriculumTypesRequest = (request: string) =>
  request.split('?')[0] === '/api/v2/boards' || request.startsWith('/api/v2/search/types')

/**
 * `search/types` for the boards, a board's levels, a level's subjects or a subject's topics, answered from the curriculum model when
 * its switch is on (same ids, same shape), else null; the boards list too. Every list on the site loads through it, so they
 * all switch at once.
 */
export const curriculumSearchTypes = async (request: string, params?: Record<string, unknown>) => {
  if (!isCurriculumTypesRequest(request)) return null
  if (request.split('?')[0] === '/api/v2/boards') {
    const boards = await curriculumBoards()
    return boards ? { succeeded: true, status: 200, data: boards } : null
  }
  if (!request.startsWith('/api/v2/search/types')) return null
  const query = { ...Object.fromEntries(new URLSearchParams(request.split('?')[1] ?? '')), ...params } as Record<string, unknown>
  const type = String(query.type ?? '')
  // The boards list asked the old way (type=section): the website's boards, by the same ids, as a string id like the rest.
  if (type === 'section') {
    const boards = await curriculumBoards()
    return boards ? { succeeded: true, status: 200, data: boards.map(t => ({ ...t, id: String(t.id) })) } : null
  }
  const parentKey = TYPE_PARENTS[type]
  if (!parentKey || !query[parentKey]) return null
  const items = await curriculumTypeList(type as 'base' | 'lesson' | 'topic', String(query[parentKey]))
  return items ? { succeeded: true, status: 200, data: items } : null
}
