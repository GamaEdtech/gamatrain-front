import type { ApiResult } from '@/types'

// Bookmarks live on the backend (`/api/v2/bookmarks`, the caller's own) since gama-api went away.
export type BookmarkContentType = 'papers' | 'exams'

export interface BookmarkItem {
  contentType: 'Paper' | 'Exam'
  contentId: number
  // null once the item is no longer published; the bookmark stays until the user removes it.
  title: string | null
  creationDate: string
}

export interface BookmarkList {
  total: number
  items: BookmarkItem[]
}

const failed = 'The operation failed. Please try again later.'

export const useBookmark = () => {
  const { $toast } = useNuxtApp()
  const loading = ref(false)

  const run = async <T>(request: () => Promise<ApiResult<T>>, quiet = false): Promise<ApiResult<T> | null> => {
    loading.value = true
    try {
      const response = await request()
      if (!response.succeeded) {
        if (!quiet) $toast.error(response.errors?.[0]?.message || failed)
        return null
      }
      return response
    }
    catch {
      if (!quiet) $toast.error(failed)
      return null
    }
    finally {
      loading.value = false
    }
  }

  const isBookmarked = async (type: BookmarkContentType, id: string | number) =>
    (await run(() => useApiService.get<ApiResult<{ bookmarked: boolean }>>(`/api/v2/bookmarks/${type}/${id}`), true))?.data?.bookmarked ?? false

  const addBookmark = async (type: BookmarkContentType, id: string | number) =>
    (await run(() => useApiService.put<ApiResult<boolean>>(`/api/v2/bookmarks/${type}/${id}`, {}))) !== null

  const removeBookmark = async (type: BookmarkContentType, id: string | number) =>
    (await run(() => useApiService.remove<ApiResult<boolean>>(`/api/v2/bookmarks/${type}/${id}`))) !== null

  const getBookmarks = async (params: { type?: BookmarkContentType, page?: number, pageSize?: number }) =>
    (await run(() => useApiService.get<ApiResult<BookmarkList>>('/api/v2/bookmarks', params)))?.data ?? null

  return {
    isBookmarked,
    addBookmark,
    removeBookmark,
    getBookmarks,
    loading,
  }
}
