import type {
  AdminTutorialVideoDTO,
  AdminTutorialVideoEditDTO,
  ApiResult,
  GetAdminTutorialVideoParams,
} from '@/types'

const BASE = '/api/v2/admin/tutorialvideos'

/**
 * Tutorial videos for review: the video bot uploads them, the admin watches one, edits what goes to YouTube and
 * approves or rejects it; the backend's job uploads approved videos to the channel.
 */
export const useTutorialVideoAdmin = () => {
  const { $toast } = useNuxtApp()
  const { handleApiResponseError, handleApiCatchError } = useApiErrorHandler()

  const list = ref<AdminTutorialVideoDTO[]>([])
  const totalCount = ref(0)
  const pageCount = ref(0)
  const loadingList = ref(false)
  const loadingAction = ref(false)

  /** Runs a call, shows the backend's error when it fails, and answers its data (null on failure). */
  const call = async <T>(request: () => Promise<ApiResult<T>>, success?: string): Promise<T | null> => {
    loadingAction.value = true
    try {
      const response = await request()
      if (!response.succeeded) {
        handleApiResponseError(response)
        return null
      }

      if (success) $toast.success(success)
      return (response.data ?? true) as T
    }
    catch (err: unknown) {
      handleApiCatchError(err)
      return null
    }
    finally {
      loadingAction.value = false
    }
  }

  const getList = async (params: GetAdminTutorialVideoParams) => {
    loadingList.value = true
    const query: Record<string, string | number> = { page: params.page, pageSize: params.pageSize }
    if (params.status) query.status = params.status
    if (params.tutorialId) query.tutorialId = params.tutorialId
    try {
      const response = await useApiService.get<ApiResult<{ total: number, items: AdminTutorialVideoDTO[] }>>(BASE, query)
      if (!response.succeeded) handleApiResponseError(response)
      list.value = response.data?.items ?? []
      totalCount.value = response.data?.total ?? 0
    }
    catch (err: unknown) {
      handleApiCatchError(err)
      list.value = []
      totalCount.value = 0
    }
    pageCount.value = Math.ceil(totalCount.value / params.pageSize)
    loadingList.value = false
  }

  const getVideo = async (id: number | string): Promise<AdminTutorialVideoDTO | null> => {
    try {
      const response = await useApiService.get<ApiResult<AdminTutorialVideoDTO>>(`${BASE}/${id}`)
      if (!response.succeeded) {
        handleApiResponseError(response)
        return null
      }
      return response.data ?? null
    }
    catch (err: unknown) {
      handleApiCatchError(err)
      return null
    }
  }

  const save = (id: number, item: AdminTutorialVideoEditDTO, published: boolean) =>
    call(() => useApiService.put<ApiResult<boolean>>(`${BASE}/${id}`, item), published ? 'Saved and changed on YouTube.' : 'Saved.')

  const approve = (id: number, item: AdminTutorialVideoEditDTO) =>
    call(() => useApiService.put<ApiResult<boolean>>(`${BASE}/${id}/approve`, item), 'Approved: it goes to YouTube within minutes.')

  const reject = (id: number, note: string) =>
    call(() => useApiService.put<ApiResult<boolean>>(`${BASE}/${id}/reject`, { note }), 'Rejected.')

  const retry = (id: number) =>
    call(() => useApiService.put<ApiResult<boolean>>(`${BASE}/${id}/retry`, {}), 'Queued again for YouTube.')

  /** A JPEG or PNG of at most 2 MB; a published video's YouTube thumbnail is replaced too. */
  const replaceCover = (id: number, file: File, published: boolean) => {
    const form = new FormData()
    form.append('file', file)
    return call(() => useApiService.put<ApiResult<boolean>>(`${BASE}/${id}/thumbnail`, form), published ? 'Cover replaced on YouTube.' : 'Cover replaced.')
  }

  const remove = (id: number) =>
    call(() => useApiService.remove<ApiResult<boolean>>(`${BASE}/${id}`), 'Video deleted.')

  return { list, totalCount, pageCount, loadingList, loadingAction, getList, getVideo, save, approve, reject, retry, replaceCover, remove }
}
