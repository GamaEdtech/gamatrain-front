import type { ApiResult, ExamReviewDTO, ExamReviewPromptDTO, ExamReviewsDTO } from '@/types'

/** An exam's reviews (rating and comments): reading them, and the signed-in participant's own one. */
export const useExamReviews = () => {
  const { handleApiResponseError, handleApiCatchError } = useApiErrorHandler()
  const saving = ref(false)

  /** The public summary and comments; `asGuest` leaves the token out (server rendering, cacheable). */
  const getReviews = async (examId: string | number, page = 1, asGuest = false) => {
    try {
      const response = await useApiService.get<ApiResult<ExamReviewsDTO>>(
        `/api/v2/exams/${examId}/reviews`,
        { page, pageSize: 10 },
        asGuest ? { public: true, credentials: 'omit' } : undefined,
      )
      return response.succeeded ? response.data : null
    }
    catch {
      return null
    }
  }

  /** Posts the review, or changes it within 30 minutes of posting (a review can't be deleted). */
  const saveReview = async (examId: string | number, rating: number, comment: string) => {
    saving.value = true
    try {
      const response = await useApiService.post<ApiResult<ExamReviewDTO>>(`/api/v2/exams/${examId}/reviews`, { rating, comment })
      if (response.succeeded) return response.data
      handleApiResponseError(response)
    }
    catch (err: unknown) {
      handleApiCatchError(err)
    }
    finally {
      saving.value = false
    }
    return null
  }

  /** Whether to show the "how was this exam?" step before the result. Any failure means no: the result never waits on it. */
  const getPrompt = async (examId: string | number) => {
    try {
      const response = await useApiService.get<ApiResult<ExamReviewPromptDTO>>(`/api/v2/exams/${examId}/reviews/prompt`)
      return response.succeeded ? response.data : null
    }
    catch {
      return null
    }
  }

  /** The user went on to the result without rating: that exam isn't asked about again. Best effort, never shown as an error. */
  const skipPrompt = async (examId: string | number) => {
    try {
      await useApiService.post<ApiResult<boolean>>(`/api/v2/exams/${examId}/reviews/skip`, {})
    }
    catch {
      // Nothing to tell the user: the worst case is being asked about this exam once more.
    }
  }

  /** Saves a review without the page's error toasts (the review step moves on to the result either way). */
  const saveReviewQuietly = async (examId: string | number, rating: number, comment: string) => {
    try {
      const response = await useApiService.post<ApiResult<ExamReviewDTO>>(`/api/v2/exams/${examId}/reviews`, { rating, comment })
      return response.succeeded ? response.data : null
    }
    catch {
      return null
    }
  }

  return { getReviews, saveReview, saving, getPrompt, skipPrompt, saveReviewQuietly }
}
