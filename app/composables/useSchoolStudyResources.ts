import type { ApiResult } from '@/types'

/** A tab of a school's study resources, by the search page's type names. */
export type SchoolResourceType = 'paper' | 'study-materials' | 'exam' | 'tutorial'

/** One item: the fields of the backend's search rows (the board's own search list) that the list shows. */
export interface SchoolResourceItem {
  id: string | number
  title: string
  title_url?: string | null
  edu_year?: string | number | null
  tests_num?: string | number | null
}

export interface SchoolResourceTab {
  type: SchoolResourceType
  total: number
  items: SchoolResourceItem[]
}

export interface SchoolResourceBoard {
  /** The board's code (its lookup id), as the school's `boards` give it. */
  code: number
  tabs: SchoolResourceTab[]
}

/**
 * A school page's study resources (`search/schools/{id}/resources`): for each board the school follows, the tabs whose
 * board search list (the "See all" page's own) has at least 5 items, with that list's total and 5 of its rows picked for
 * this school. The backend leaves out short tabs and empty boards. The same for every visitor, so no token or cookie is
 * sent and the CDN can cache it; loaded during SSR so the links are in the HTML crawlers read. Only asked when the school has an enabled board; a failed request is just no section.
 */
export const useSchoolStudyResources = (schoolId: MaybeRefOrGetter<string | number>, enabled: MaybeRefOrGetter<boolean>) =>
  useAsyncData(
    () => `school-resources-${toValue(schoolId)}-${toValue(enabled)}`,
    async () => {
      if (!toValue(enabled)) return [] as SchoolResourceBoard[]
      try {
        const response = await useApiService.get<ApiResult<{ boards?: SchoolResourceBoard[] }>>(
          `/api/v2/search/schools/${toValue(schoolId)}/resources`,
          {},
          { public: true, credentials: 'omit' },
        )
        return response.data?.boards ?? []
      }
      catch {
        return [] as SchoolResourceBoard[]
      }
    },
    { default: () => [] as SchoolResourceBoard[] },
  )
