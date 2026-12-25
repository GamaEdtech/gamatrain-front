import type { ApiResult, PublicProfileRelatedTeachersDTO } from '@/types'

const RELATED_TEACHERS_LIMIT = 20
const loadingGetData = ref(false)

export const useRelatedTeachers = () => {
  const { handleApiResponseError, handleApiCatchError, createApiFailure } = useApiErrorHandler()
  const auth = useAuth()

  const getData = async (handle: string, limit = RELATED_TEACHERS_LIMIT) => {
    loadingGetData.value = true

    try {
      const response = await useApiService.get<ApiResult<PublicProfileRelatedTeachersDTO>>(
        `/api/v2/identities/profiles/${encodeURIComponent(handle)}/related-teachers`,
        { limit },
        // Sent explicitly, as getItemById does: useApiService adds the token in the browser only, and the server render
        // must ask as the viewer too, or the owner of a private profile (and their connections) never see this section.
        auth.isAuthenticated.value ? { headers: { Authorization: `Bearer ${auth.getUserToken()}` } } : undefined,
      )

      if (!response.succeeded) {
        handleApiResponseError(response, undefined, import.meta.client)
      }

      return response
    }
    catch (err: unknown) {
      handleApiCatchError(err, undefined, import.meta.client)
      return createApiFailure<PublicProfileRelatedTeachersDTO>(err)
    }
    finally {
      loadingGetData.value = false
    }
  }

  return { getData, loadingGetData }
}
