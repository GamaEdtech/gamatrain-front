import type { ApiResult } from '@/types'
import type { DownloadPaperEventsDTO, DownloadPaperReportDTO, DownloadReportClassificationOptionDTO, DownloadReportFilterOptionDTO, DownloadReportFiltersDTO, DownloadReportQuery } from '@/types/downloadReport'

const disambiguateTitles = <T extends number | string>(options: DownloadReportFilterOptionDTO<T>[]) => {
  const counts = new Map<string, number>()
  for (const { title } of options) {
    const key = title.toLowerCase()
    counts.set(key, (counts.get(key) ?? 0) + 1)
  }

  return options.map(option => counts.get(option.title.toLowerCase()) === 1
    ? option
    : { ...option, title: `${option.title} (${option.value})` })
}

export const getBoardClassifications = (options: DownloadReportClassificationOptionDTO[], boardId: number | null) =>
  boardId === null ? [] : disambiguateTitles(options.filter(option => option.boardIds.includes(boardId)))

export const useDownloadReport = () => {
  const getReport = async <T>(path: string, { boardId, classificationId, fileType, paid, channel, ...range }: DownloadReportQuery) => {
    const response = await useApiService.get<ApiResult<T>>(path, {
      ...range,
      boardId: boardId ?? undefined,
      classificationId: classificationId ?? undefined,
      fileType: fileType ?? undefined,
      paid: paid ?? undefined,
      channel: channel ?? undefined,
    })

    if (!response.succeeded || !response.data) {
      throw new Error('The download report could not be loaded.')
    }
    return response.data
  }

  const getFilterOptions = async () => {
    const response = await useApiService.get<ApiResult<DownloadReportFiltersDTO>>('/api/v2/admin/download-reports/filters')
    if (!response.succeeded || !Array.isArray(response.data?.boards) || !Array.isArray(response.data.classifications) || !Array.isArray(response.data.fileTypes)) {
      throw new Error('The report filters could not be loaded.')
    }
    const todayUtc = response.data.todayUtc
    return {
      todayUtc: typeof todayUtc === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(todayUtc) ? todayUtc : undefined,
      boards: disambiguateTitles(response.data.boards),
      classifications: response.data.classifications,
      fileTypes: disambiguateTitles(response.data.fileTypes),
      channels: response.data.channels ?? [],
    }
  }

  const getPaperReport = (query: DownloadReportQuery) =>
    getReport<DownloadPaperReportDTO>('/api/v2/admin/download-reports/papers', query)

  const getPaperEvents = (paperId: number, query: DownloadReportQuery) =>
    getReport<DownloadPaperEventsDTO>(`/api/v2/admin/download-reports/papers/${paperId}/events`, query)

  return { getPaperReport, getPaperEvents, getFilterOptions }
}
