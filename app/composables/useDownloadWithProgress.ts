import type {
  BodyRequestDownloadDTO,
  ContentTypeDownload,
  DownloadResponseDTO,
} from '@/types'

type DownloadType = string

interface DownloadTrackingPayload {
  file_type: 'multimedia' | 'past_paper' | 'quiz' | 'exam'
  file_name: string
  file_url: string
}

interface UseDownloadWithProgressOptions {
  contentType: ContentTypeDownload
  id: string | number
  allowGuestDownload?: boolean
  trackPayload: () => DownloadTrackingPayload
  onDownloaded?: (data: DownloadResponseDTO) => void
  onInsufficientBalance?: () => void
  onUpgradeSuggestions?: (data: DownloadResponseDTO) => void
}

interface StartDownloadParams {
  type: DownloadType
  /** A past paper file's id, from the paper's `files` list. */
  fileId?: string | number
}

const getDownloadKey = (type: DownloadType, fileId?: string | number) =>
  fileId ? `${type}-${fileId}` : type

const getDownloadErrorMessage = (status: number) => {
  switch (status) {
    case 400:
      return 'Invalid request.'
    case 401:
      return 'You are not authorized.'
    case 403:
      return 'Access denied.'
    case 404:
      return 'File not found.'
    case 429:
      return 'Too many requests. Please try again later.'
    case 500:
      return 'Server error. Please try again later.'
    case 502:
    case 503:
    case 504:
      return 'Server is temporarily unavailable.'
    default:
      return `Download failed. Error code: ${status}`
  }
}

export const useDownloadWithProgress = (options: UseDownloadWithProgressOptions) => {
  const { $toast } = useNuxtApp()
  const auth = useAuth()
  const router = useRouter()
  const { trackFileDownload } = useGtmEvents()
  const { downloadFile, downloadFreePaperFile } = useDownload()

  const downloadProgress = ref<Record<string, number>>({})
  const downloadingItems = ref<Set<string>>(new Set())

  const clearDownload = (type: DownloadType, fileId?: string | number) => {
    const key = getDownloadKey(type, fileId)
    downloadingItems.value.delete(key)
    Reflect.deleteProperty(downloadProgress.value, key)
  }

  const getDownloadProgress = (type: DownloadType, fileId?: string | number) =>
    downloadProgress.value[getDownloadKey(type, fileId)] || 0

  const isDownloading = (type: DownloadType, fileId?: string | number) =>
    downloadingItems.value.has(getDownloadKey(type, fileId))

  const redirectToLogin = () => {
    router.push({
      query: { ...router.currentRoute.value.query, auth_form: 'login', auth_noredirect: 'true' },
      hash: router.currentRoute.value.hash,
    })
  }

  const saveBlobWithProgress = (
    fileUrl: string,
    fileName: string,
    onProgress: (progress: number) => void,
  ) =>
    new Promise<void>((resolve, reject: (error: { status?: number }) => void) => {
      const xhr = new XMLHttpRequest()
      xhr.open('GET', fileUrl, true)
      xhr.responseType = 'blob'

      xhr.onprogress = (event) => {
        if (event.lengthComputable) {
          const percentComplete = 60 + (event.loaded / event.total) * 40
          onProgress(Math.min(percentComplete, 100))
        }
      }

      xhr.onload = () => {
        if (xhr.status >= 200 && xhr.status < 300) {
          const blob = xhr.response
          const url = window.URL.createObjectURL(blob)
          const a = document.createElement('a')
          a.href = url
          a.download = fileName || 'file.pdf'
          document.body.appendChild(a)
          a.click()
          a.remove()
          window.URL.revokeObjectURL(url)
          resolve()
          return
        }

        reject({ status: xhr.status })
      }

      xhr.onerror = () => reject({})
      xhr.send()
    })

  const startDownload = async ({ type, fileId }: StartDownloadParams) => {
    const downloadKey = getDownloadKey(type, fileId)
    downloadingItems.value.add(downloadKey)
    downloadProgress.value[downloadKey] = 0

    const isGuest = !auth.isAuthenticated.value
    const paperFileId = options.contentType === 'PastPaper' && options.allowGuestDownload ? Number(fileId) : 0
    if (isGuest && (!Number.isSafeInteger(paperFileId) || paperFileId <= 0)) {
      clearDownload(type, fileId)
      redirectToLogin()
      return
    }

    if (!isGuest) trackFileDownload(options.trackPayload())

    let progressInterval: ReturnType<typeof setInterval> | null = null

    try {
      progressInterval = setInterval(() => {
        const currentProgress = downloadProgress.value[downloadKey] ?? 0
        if (currentProgress < 50) {
          downloadProgress.value[downloadKey] = currentProgress + Math.random() * 15
        }
      }, 100)

      const request: BodyRequestDownloadDTO = {
        contentType: options.contentType,
        id: Number(options.id),
        // A past paper file goes by its id; other content needs no file.
        fileId: fileId ? Number(fileId) : undefined,
      }
      const response = isGuest
        ? await downloadFreePaperFile(request.id, paperFileId)
        : await downloadFile(request)

      downloadProgress.value[downloadKey] = 60
      clearInterval(progressInterval)
      progressInterval = null

      if (response.succeeded && response.data) {
        const hasDownloadUrl = Boolean(response.data.url)
        if (hasDownloadUrl) {
          await saveBlobWithProgress(response.data.url, response.data.name, (progress) => {
            downloadProgress.value[downloadKey] = progress
          })

          if (isGuest) trackFileDownload(options.trackPayload())
          downloadProgress.value[downloadKey] = 100
          options.onDownloaded?.(response.data)

          setTimeout(() => {
            clearDownload(type, fileId)
          }, 1000)
        }

        if (!hasDownloadUrl) {
          clearDownload(type, fileId)
        }

        return
      }

      if (response.data && response.data.upgradeSuggestions && response.data.upgradeSuggestions.length > 0) {
        options.onUpgradeSuggestions?.(response.data)
        clearDownload(type, fileId)
        return
      }

      const message = response.errors?.[0]?.message
      if (isGuest) {
        if (message === 'SignInRequired') redirectToLogin()
        else $toast.error('This file could not be downloaded. Please try again.')
      }
      else if (message === 'InsufficientBalance') {
        options.onInsufficientBalance?.()
      }
      clearDownload(type, fileId)
    }
    catch (error: unknown) {
      clearDownload(type, fileId)
      const status = (error as { status?: number }).status
      $toast.error(status ? getDownloadErrorMessage(status) : 'Download failed. Please try again.')
    }
    finally {
      if (progressInterval) {
        clearInterval(progressInterval)
      }
    }
  }

  return {
    clearDownload,
    getDownloadProgress,
    isDownloading,
    startDownload,
  }
}
