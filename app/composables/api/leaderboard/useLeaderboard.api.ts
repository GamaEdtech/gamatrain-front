import type {
  ApiResult,
  BadgesDTO,
  LeaderboardBoardDTO,
  LeaderboardGroupDTO,
  LeaderboardMeDTO,
  LeaderboardPeriod,
  LeaderboardSchoolsDTO,
  LeaderboardScope,
  LeaderboardSource,
} from '@/types'

/**
 * The leaderboard and badges. `getBoard` (global scope) and `getSchools` work for guests; everything else needs a
 * signed-in user, so a guest page must not call it (a 401 sends the visitor to the login page).
 */
export const useLeaderboard = () => {
  const { handleApiResponseError, handleApiCatchError, createApiFailure } = useApiErrorHandler()
  const loading = ref(false)

  const run = async <T>(call: () => Promise<ApiResult<T>>, silent = false): Promise<ApiResult<T>> => {
    loading.value = true
    try {
      const response = await call()
      if (!response.succeeded && !silent) handleApiResponseError(response)
      return response
    }
    catch (err: unknown) {
      if (!silent) handleApiCatchError(err)
      return createApiFailure<T>(err)
    }
    finally {
      loading.value = false
    }
  }

  const getBoard = (period: LeaderboardPeriod = 'Week', scope: LeaderboardScope = 'Global', source: LeaderboardSource = 'All') =>
    run(() => useApiService.get<ApiResult<LeaderboardBoardDTO>>('/api/v2/leaderboard', { period, scope, source }))

  const getGroup = () => run(() => useApiService.get<ApiResult<LeaderboardGroupDTO>>('/api/v2/leaderboard/group'))

  const getSchools = () => run(() => useApiService.get<ApiResult<LeaderboardSchoolsDTO>>('/api/v2/leaderboard/schools'))

  /** Level, this week, group summary and history: the dashboard's "your place". Silent: the dashboard still works without it. */
  const getMe = () => run(() => useApiService.get<ApiResult<LeaderboardMeDTO>>('/api/v2/leaderboard/me'), true)

  const setHidden = (hidden: boolean) =>
    run(() => useApiService.put<ApiResult<boolean>>('/api/v2/leaderboard/settings', { hidden }))

  const getBadges = () => run(() => useApiService.get<ApiResult<BadgesDTO>>('/api/v2/badges/me'), true)

  /** Marks the new badges as celebrated, so the unlock moment shows once. */
  const markBadgesSeen = () => run(() => useApiService.post<ApiResult<number>>('/api/v2/badges/seen', {}), true)

  return { loading, getBoard, getGroup, getSchools, getMe, setHidden, getBadges, markBadgesSeen }
}
