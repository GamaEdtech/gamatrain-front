import type {
  ApiResult,
  ExamResultDTO,
  GetDataParamsExamResult,
  ResponseListDTO,
  ExamResultResponseDTO,
  ExamAnalyzeDetailResponseDTO,
  ExamResultDetailDTO,
  ExamSelfMarkQuestionDTO,
  ExamAiMarkingStatusDTO,
  ExamAiMarkResponseDTO,
} from '@/types'

export const useExamResult = () => {
  const { handleApiResponseError, handleApiCatchError, createApiFailure } = useApiErrorHandler()

  const data = ref<ExamResultDTO[]>([])
  const totalCount = ref(0)
  const pageCount = ref(0)
  const loadingGetData = ref(true)
  const loadingGetItemById = ref(false)
  const loadingGetAnalyzeResultExam = ref(false)
  const loadingSelfMark = ref(false)

  const getData = async (params: GetDataParamsExamResult) => {
    const { page, pageSize, section, base, lesson } = params
    loadingGetData.value = true

    try {
      const response = await useApiService.get<
        ApiResult<ResponseListDTO<ExamResultDTO>>
      >('/api/v2/exams/results', {
        perpage: pageSize,
        page,
        section: section || '',
        base: base || '',
        lesson: lesson || '',
      })

      if (response.data && response.succeeded) {
        data.value = response.data.list
        totalCount.value = Number(response.data.num)
        pageCount.value = Math.ceil(totalCount.value / pageSize)
      }
      else {
        data.value = []
        totalCount.value = 0
        pageCount.value = 0
        handleApiResponseError(response)
      }

      return response
    }
    catch (err: unknown) {
      handleApiCatchError(err)

      data.value = []
      totalCount.value = 0
      pageCount.value = 0
      return createApiFailure<ResponseListDTO<ExamResultDTO>>(err)
    }
    finally {
      loadingGetData.value = false
    }
  }

  /** quiet: reload without the loading skeleton (the result page polling while the AI marks). */
  const getItemById = async (id: string | number, quiet = false) => {
    if (!quiet) loadingGetItemById.value = true

    try {
      const response = await useApiService.get<ApiResult<ExamResultResponseDTO>>(
        `/api/v2/exams/${id}/result`,
      )
      if (response.data == null || !response.succeeded) {
        handleApiResponseError(response)
      }

      return response
    }
    catch (err: unknown) {
      handleApiCatchError(err)

      return createApiFailure<ExamResultResponseDTO>(err)
    }
    finally {
      if (!quiet) loadingGetItemById.value = false
    }
  }

  const getAnalyzeResultExam = async (id: string | number) => {
    loadingGetAnalyzeResultExam.value = true

    try {
      const response = await useApiService.post<ApiResult<ExamAnalyzeDetailResponseDTO>>(
        `/api/v2/exams/${id}/analysis`,
      )
      if (response.data == null || !response.succeeded) {
        // A refused charge is answered with the payment modal, not an error toast.
        const isPaymentRefusal = !!response.data?.upgradeSuggestions?.length
          || response.errors?.[0]?.message === 'InsufficientBalance'
        handleApiResponseError(response, undefined, !isPaymentRefusal)
      }

      return response
    }
    catch (err: unknown) {
      handleApiCatchError(err)

      return createApiFailure<ExamAnalyzeDetailResponseDTO>(err)
    }
    finally {
      loadingGetAnalyzeResultExam.value = false
    }
  }

  // The student's own marks for written answers; answers with the whole result again. Self marks never change the score.
  const selfMark = async (resultId: string | number, questions: ExamSelfMarkQuestionDTO[]) => {
    loadingSelfMark.value = true

    try {
      const response = await useApiService.post<ApiResult<ExamResultDetailDTO>>(
        `/api/v2/exams/${resultId}/result/self-mark`,
        { questions },
      )
      if (response.data == null || !response.succeeded) {
        handleApiResponseError(response)
      }

      return response
    }
    catch (err: unknown) {
      handleApiCatchError(err)

      return createApiFailure<ExamResultDetailDTO>(err)
    }
    finally {
      loadingSelfMark.value = false
    }
  }

  const loadingAiMark = ref(false)

  /** Whether the caller can have answers AI-marked now, the price per answer and the gems left. */
  const getAiMarkingStatus = async () => {
    try {
      return await useApiService.get<ApiResult<ExamAiMarkingStatusDTO>>('/api/v2/exams/ai-marking')
    }
    catch (err: unknown) {
      return createApiFailure<ExamAiMarkingStatusDTO>(err)
    }
  }

  /** Sends the result's written answers for AI marking. A refusal for no plan or no gems left is answered with the
   * plans (upgradeSuggestions), not an error toast. */
  const requestAiMarking = async (resultId: string | number) => {
    loadingAiMark.value = true
    try {
      const response = await useApiService.post<ApiResult<ExamAiMarkResponseDTO>>(`/api/v2/exams/${resultId}/result/ai-mark`, {})
      if (!response.succeeded) {
        const reference = response.errors?.[0]?.reference
        const isPlanRefusal = reference === 'noSubscription' || reference === 'noQuota'
        handleApiResponseError(response, undefined, !isPlanRefusal)
      }

      return response
    }
    catch (err: unknown) {
      handleApiCatchError(err)
      return createApiFailure<ExamAiMarkResponseDTO>(err)
    }
    finally {
      loadingAiMark.value = false
    }
  }

  return {
    getAiMarkingStatus,
    requestAiMarking,
    loadingAiMark,
    selfMark,
    loadingSelfMark,
    loadingGetData,
    data,
    getData,
    totalCount,
    pageCount,
    getItemById,
    loadingGetItemById,
    getAnalyzeResultExam,
    loadingGetAnalyzeResultExam,
  }
}
