import type { ApiResult, PublicProfileContentDTO } from '@/types'

const PROFILE_CONTENT_LIMIT = 20
const loadingGetData = ref(false)

export const useProfileContent = () => {
  const { handleApiResponseError, handleApiCatchError, createApiFailure } = useApiErrorHandler()
  const auth = useAuth()

  const getData = async (handle: string, limit = PROFILE_CONTENT_LIMIT) => {
    loadingGetData.value = true

    try {
      const response = await useApiService.get<ApiResult<PublicProfileContentDTO>>(
        `/api/v2/identities/profiles/${encodeURIComponent(handle)}/content`,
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
      return createApiFailure<PublicProfileContentDTO>(err)
    }
    finally {
      loadingGetData.value = false
    }
  }

  return { getData, loadingGetData }
}
