import type {
  ApiResult,
  PracticeAnswerResultDTO,
  PracticeCatalogItemDTO,
  PracticeLeaderboardDTO,
  PracticeProfileDTO,
  PracticeReminderEmailDTO,
  PracticeReminderStatusDTO,
  PracticeRoundDTO,
  PracticeRoundSummaryDTO,
  PracticeScenarioCandidateDTO,
  PracticeScenarioFeedbackBody,
  PracticeScenarioListDTO,
  PracticeScenarioSaveBody,
  PracticeStatsDTO,
  PracticeThemeDTO,
} from '@/types'
import type { SearchParameters } from '@/composables/useApiService'

/** The browser's IANA time zone, so the daily goal and the reminder follow the player's own day. */
export const practiceTimeZone = () => {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || undefined
  }
  catch {
    return undefined
  }
}

/**
 * The daily practice game. Answers are checked by the server: a round's questions come without their answers, and the
 * client only sends the chosen option and the seconds it took.
 */
export const usePractice = () => {
  const { handleApiResponseError, handleApiCatchError, createApiFailure } = useApiErrorHandler()

  // `quiet`: the caller shows its own message (e.g. a refused purchase), so no toast.
  const run = async <T>(call: () => Promise<ApiResult<T>>, fallback?: T, quiet = false): Promise<ApiResult<T>> => {
    try {
      const response = await call()
      if (!response.succeeded && !quiet) handleApiResponseError(response)
      return response
    }
    catch (err: unknown) {
      if (!quiet) handleApiCatchError(err)
      return createApiFailure<T>(err, fallback)
    }
  }

  const query = (params: Record<string, string | number | boolean | undefined | null>) =>
    Object.fromEntries(Object.entries(params).filter(([, v]) => v !== undefined && v !== null).map(([k, v]) => [k, String(v)])) as unknown as SearchParameters

  return {
    getProfile: () => run(() => useApiService.get<ApiResult<PracticeProfileDTO>>('/api/v2/practice/me')),
    /** Always the GAMA board: its levels, or a level's subjects. */
    getCatalog: (qualificationId?: number | null) =>
      run(() => useApiService.get<ApiResult<PracticeCatalogItemDTO[]>>('/api/v2/practice/catalog', query({ qualificationId }))),
    startRound: (selection: { qualificationId?: number | null, syllabusId?: number | null }) =>
      run(() => useApiService.post<ApiResult<PracticeRoundDTO>>('/api/v2/practice/rounds', { ...selection, timeZone: practiceTimeZone() })),
    /** Quiet: the game shows its own message, and a repeated answer comes back as the first one (`repeated`). */
    answer: (roundId: number, body: { questionId: number, choice: number, seconds: number }) =>
      run(() => useApiService.post<ApiResult<PracticeAnswerResultDTO>>(`/api/v2/practice/rounds/${roundId}/answers`, body), undefined, true),
    finishRound: (roundId: number) =>
      run(() => useApiService.post<ApiResult<PracticeRoundSummaryDTO>>(`/api/v2/practice/rounds/${roundId}/finish`, {})),
    getThemes: () => run(() => useApiService.get<ApiResult<PracticeThemeDTO[]>>('/api/v2/practice/themes')),
    purchaseTheme: (code: string) =>
      run(() => useApiService.post<ApiResult<PracticeThemeDTO>>(`/api/v2/practice/themes/${encodeURIComponent(code)}/purchase`, {}), undefined, true),
    equipTheme: (code: string) =>
      run(() => useApiService.put<ApiResult<boolean>>(`/api/v2/practice/themes/${encodeURIComponent(code)}/equip`, {}), false),
    updateSettings: (body: { reminders?: boolean, goalMinutes?: number }) =>
      run(() => useApiService.put<ApiResult<PracticeProfileDTO>>('/api/v2/practice/settings', { ...body, timeZone: practiceTimeZone() })),
    /** `quiet` for the home screen's background hint, which has nothing to show on failure. */
    getLeaderboard: (quiet = false) => run(() => useApiService.get<ApiResult<PracticeLeaderboardDTO>>('/api/v2/practice/leaderboard'), undefined, quiet),
    /** The reminder email's stop link: anonymous, the token is the credential. */
    unsubscribe: (params: { userId: string, token: string }) =>
      run(() => useApiService.get<ApiResult<boolean>>('/api/v2/practice/unsubscribe', params as unknown as SearchParameters), false, true),

    // Admin only.
    getStats: (days: number) => run(() => useApiService.get<ApiResult<PracticeStatsDTO>>('/api/v2/admin/practice/stats', query({ days }))),
    getReminderStatus: () => run(() => useApiService.get<ApiResult<PracticeReminderStatusDTO>>('/api/v2/admin/practice/reminders/status')),
    setRemindersPaused: (paused: boolean) =>
      run(() => useApiService.put<ApiResult<boolean>>(`/api/v2/admin/practice/reminders/status?paused=${paused}`, {}), false),
    // Scenarios: delegable content work (admin/practicescenarios).
    getScenarios: (params: { status?: string | null, syllabusId?: number | null, feedback?: boolean, page: number, size: number }) =>
      run(() => useApiService.get<ApiResult<PracticeScenarioListDTO>>('/api/v2/admin/practicescenarios', query(params))),
    getScenarioCandidates: (params: { syllabusId?: number | null, take: number }) =>
      run(() => useApiService.get<ApiResult<PracticeScenarioCandidateDTO[]>>('/api/v2/admin/practicescenarios/candidates', query(params))),
    saveScenario: (questionId: number, body: PracticeScenarioSaveBody) =>
      run(() => useApiService.put<ApiResult<boolean>>(`/api/v2/admin/practicescenarios/${questionId}`, body), false, true),
    reviewScenario: (questionId: number, approve: boolean) =>
      run(() => useApiService.patch<ApiResult<boolean>>(`/api/v2/admin/practicescenarios/${questionId}/review?approve=${approve}`, {}), false),
    commentScenario: (questionId: number, body: PracticeScenarioFeedbackBody) =>
      run(() => useApiService.patch<ApiResult<boolean>>(`/api/v2/admin/practicescenarios/${questionId}/feedback`, body), false),
    deleteScenario: (questionId: number) =>
      run(() => useApiService.remove<ApiResult<boolean>>(`/api/v2/admin/practicescenarios/${questionId}`), false),
    previewReminder: (userId: number) =>
      run(() => useApiService.get<ApiResult<PracticeReminderEmailDTO>>('/api/v2/admin/practice/reminders/preview', query({ userId }))),
  }
}
