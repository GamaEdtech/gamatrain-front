import type { ApiErrorItem, ApiResult, NormalizedApiError } from '@/types'

const DEFAULT_API_ERROR_MESSAGE = 'The operation failed. Please try again later.'
const DEFAULT_DISCONNECT_MESSAGE = 'Can\'t reach Gamatrain. Check your connection and try again.'
const SESSION_ENDED_MESSAGE = 'Your session has ended. Sign in again to continue.'
const SERVER_ERROR_MESSAGE = 'Something went wrong on our side. Please try again.'

const isRecord = (value: unknown): value is Record<string, unknown> => {
  return typeof value === 'object' && value !== null
}

const getString = (value: unknown): string | undefined => {
  return typeof value === 'string' && value.trim() ? value : undefined
}

const getNumber = (value: unknown): number | undefined => {
  return typeof value === 'number' ? value : undefined
}

// A failed $fetch (ofetch's FetchError) says `[GET] "https://...": 401 Unauthorized`: for developers, never for the screen.
const isFetchError = (error: Record<string, unknown>) =>
  error.name === 'FetchError' || ('request' in error && 'response' in error)

// What to tell the user when the server sent no message of its own.
const messageForStatus = (status: number, fallbackMessage: string) => {
  if (status === 401) return SESSION_ENDED_MESSAGE
  if (status === 403) return 'You don\'t have access to this.'
  if (status === 404) return 'We couldn\'t find what you were looking for.'
  if (status === 429) return 'Too many requests. Wait a moment and try again.'
  if (status >= 500) return SERVER_ERROR_MESSAGE
  return fallbackMessage
}

const getErrorItems = (value: unknown): ApiErrorItem[] => {
  if (!Array.isArray(value)) {
    return []
  }

  return value
    .filter(isRecord)
    .map(item => ({
      message: getString(item.message) || DEFAULT_API_ERROR_MESSAGE,
      code: getString(item.code),
      reference: getString(item.reference),
      info: getString(item.info),
      value: getString(item.value),
    }))
}

export const useApiErrorHandler = () => {
  const { $toast } = useNuxtApp()

  // Red is for what the user can fix (a wrong code, a missing field). An ended session gets no toast: useApiService
  // already opens the login dialog. A lost connection or a server failure isn't the user's doing, so it is shown calmly.
  const showErrorToast = (message: string, showToast = true, status: number | 'disconnect' = 400) => {
    if (!showToast || status === 401) return
    // An error without a status is a lost connection only when it says so; one thrown by our own code is the user's to fix.
    const lostConnection = status === 'disconnect' && message === DEFAULT_DISCONNECT_MESSAGE
    if (lostConnection || (typeof status === 'number' && status >= 500)) {
      $toast.info(message)
      return
    }
    $toast.error(message)
  }

  const normalizeApiResponseError = (
    response: ApiResult<unknown>,
    fallbackMessage = DEFAULT_API_ERROR_MESSAGE,
  ): NormalizedApiError => {
    const errors = getErrorItems(response.errors)
    const errorMessage = getString(response.error)
    const message = errors[0]?.message || errorMessage || fallbackMessage

    return {
      message: response.status === 0 && !errorMessage ? DEFAULT_DISCONNECT_MESSAGE : message,
      status: response.status === 0 ? 'disconnect' : response.status,
      errors,
      raw: response,
    }
  }

  const normalizeApiCatchError = (
    error: unknown,
    fallbackMessage = DEFAULT_API_ERROR_MESSAGE,
  ): NormalizedApiError => {
    if (typeof error === 'string') {
      return {
        message: error || fallbackMessage,
        status: 'disconnect',
        errors: [],
        raw: error,
      }
    }

    if (!isRecord(error)) {
      return {
        message: fallbackMessage,
        status: 'disconnect',
        errors: [],
        raw: error,
      }
    }

    const response = isRecord(error.response) ? error.response : undefined
    const responseData = response && isRecord(response.data) ? response.data : undefined
    const directData = isRecord(error.data) ? error.data : undefined
    const data = responseData || directData

    const status = getNumber(response?.status)
      ?? getNumber(data?.status)
      ?? getNumber(error.status)
      ?? getNumber(error.statusCode)
      ?? 0

    const errors = getErrorItems(data?.errors)
    const fetchError = isFetchError(error)
    if (fetchError && import.meta.dev) {
      console.error(error)
    }

    // The server's own message is written for the user; a fetch error's message and status text are not.
    const message = errors[0]?.message
      || getString(data?.message)
      || getString(data?.error)
      || (fetchError ? undefined : getString(error.message) || getString(error.statusMessage))
      || (status ? messageForStatus(status, fallbackMessage) : fallbackMessage)

    return {
      message: status === 0 && message === fallbackMessage ? DEFAULT_DISCONNECT_MESSAGE : message,
      status: status === 0 ? 'disconnect' : status,
      errors,
      raw: error,
    }
  }

  const handleApiResponseError = (
    response: ApiResult<unknown>,
    fallbackMessage = DEFAULT_API_ERROR_MESSAGE,
    showToast = true,
  ) => {
    const normalizedError = normalizeApiResponseError(response, fallbackMessage)
    showErrorToast(normalizedError.message, showToast, normalizedError.status)
    return normalizedError
  }

  const handleApiCatchError = (
    error: unknown,
    fallbackMessage = DEFAULT_API_ERROR_MESSAGE,
    showToast = true,
  ) => {
    const normalizedError = normalizeApiCatchError(error, fallbackMessage)
    showErrorToast(normalizedError.message, showToast, normalizedError.status)
    return normalizedError
  }

  const createApiFailure = <T>(
    error: unknown,
    data: T | null = null,
    fallbackMessage = DEFAULT_API_ERROR_MESSAGE,
  ): ApiResult<T> => {
    const normalizedError = normalizeApiCatchError(error, fallbackMessage)

    return {
      data,
      status: normalizedError.status === 'disconnect' ? 0 : normalizedError.status,
      error: normalizedError.message,
      succeeded: false,
      errors: normalizedError.errors,
    }
  }

  return {
    normalizeApiResponseError,
    normalizeApiCatchError,
    handleApiResponseError,
    handleApiCatchError,
    createApiFailure,
  }
}
