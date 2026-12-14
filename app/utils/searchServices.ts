import type {
  LegacySearchType,
  SearchCardItem,
  SearchQuery,
  SearchQueryValue,
  SearchRequestParams,
  SearchServiceId,
  SearchTypeAlias,
} from '@/types/search'
import { contentPath } from './contentPath'
import type { SlugContentType } from './contentPath'

const DETAIL_ROUTE_BY_TYPE: Partial<Record<LegacySearchType, SlugContentType>> = {
  test: 'paper',
  dars: 'tutorial',
  azmoon: 'exam',
}

export const getSearchResourceLink = (type: LegacySearchType, item: Pick<SearchCardItem, 'id' | 'title_url'>) =>
  contentPath(DETAIL_ROUTE_BY_TYPE[type] ?? 'paper', item.id, item.title_url)

export const getSearchProfileLink = (handle: string) => `/profile/${handle}`

export const getSearchResourceDescription = (item: Pick<SearchCardItem, 'description' | 'summary'>, stripHtmlTags: (value: string, length: number) => string) =>
  stripHtmlTags(String(item.description || item.summary || ''), 1200)

const SEARCH_SERVICE_BY_TYPE = {
  'test': 'paper',
  'azmoon': 'quizhub',
  'dars': 'tutorial',
  'paper': 'paper',
  'study-materials': 'study-materials',
  'quizhub': 'quizhub',
  'tutorial': 'tutorial',
  'teacher': 'teacher',
} satisfies Record<SearchTypeAlias, SearchServiceId>

const LEGACY_TYPE_BY_SEARCH_SERVICE = {
  'paper': 'test',
  'study-materials': 'test',
  'quizhub': 'azmoon',
  'tutorial': 'dars',
  'test': 'test',
  'azmoon': 'azmoon',
  'dars': 'dars',
  'teacher': 'teacher',
} satisfies Record<SearchTypeAlias, LegacySearchType>

const isSearchTypeAlias = (type: string): type is SearchTypeAlias =>
  Object.prototype.hasOwnProperty.call(SEARCH_SERVICE_BY_TYPE, type)

export const normalizeSearchService = (type: SearchQueryValue): SearchServiceId => {
  const key = String(type ?? '')
  return isSearchTypeAlias(key) ? SEARCH_SERVICE_BY_TYPE[key] : 'paper'
}

export const getLegacySearchType = (type: SearchQueryValue): LegacySearchType => {
  const key = String(type ?? '')
  return isSearchTypeAlias(key) ? LEGACY_TYPE_BY_SEARCH_SERVICE[key] : 'test'
}

export const buildSearchParams = (query: SearchQuery, page: number, perpage: number): SearchRequestParams => {
  const frontendType = normalizeSearchService(query.type)
  const params: SearchRequestParams = {
    page,
    perpage,
    noTypesStats: 1,
    title: query.title,
    section: query.section,
    base: query.base,
    lesson: query.lesson,
    type: getLegacySearchType(frontendType),
  }

  if (frontendType === 'paper') {
    params.is_paper = true
    params.test_type = query.test_type
    params.variant = query.variant
    params.edu_year = query.edu_year
    params.edu_month = query.edu_month
  }
  else if (frontendType === 'study-materials') {
    params.is_paper = false
    params.test_type = query.test_type
    params.topic = query.topic
  }
  else if (frontendType === 'quizhub') {
    params.exam_type = query.exam_type
    params.topic = query.topic
    params.edu_year = query.edu_year
    params.edu_month = query.edu_month
  }
  else if (frontendType === 'tutorial') {
    params.topic = query.topic
  }
  else {
    params.topic = query.topic
    params.test_type = query.test_type
    params.content_type = query.content_type
    params.edu_year = query.edu_year
    params.edu_month = query.edu_month
  }

  return params
}
