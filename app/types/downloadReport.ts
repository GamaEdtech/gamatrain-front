export type DownloadReportPageSize = 10 | 20 | 50

export interface DownloadReportRange {
  from: string
  to: string
}

export type DownloadReportChannel = 'Website' | 'ExamImport'

export interface DownloadReportSelection extends DownloadReportRange {
  boardId: number | null
  classificationId: number | null
  fileType: string | null
  paid: boolean | null
  channel: DownloadReportChannel | null
}

export interface DownloadReportQuery extends DownloadReportSelection {
  page: number
  pageSize: DownloadReportPageSize
}

export interface DownloadFileTypeTotalsDTO {
  fileType: string
  name: string
  total: number
  paid: number
  gemsPaid: number
}

export type DownloadReportPaymentSource = 'Points' | 'SubscriptionQuota' | 'Free' | 'Owned' | 'Unknown'

export interface DownloadReportRowDTO {
  id: number
  paperId: number
  variant: string
  channel?: DownloadReportChannel
  paperTitle: string
  classificationId: number | null
  classification: string | null
  fileType: string
  fileTypeName: string
  fileName: string
  paid: boolean
  paymentSource?: DownloadReportPaymentSource
  gemsPaid: number
  downloadedAt: string
}

export interface DownloadPaperFileTypeCountDTO {
  fileType: string
  name: string
  total: number
}

export interface DownloadPaperReportRowDTO {
  paperId: number
  paperTitle: string
  totalDownloads: number
  totalGemsPaid: number
  fileTypes: DownloadPaperFileTypeCountDTO[]
}

export interface DownloadPaperReportDTO {
  total: number
  paid: number
  totalGemsPaid: number
  totalPapers: number
  totalPurchases: number
  quotaPurchases: number
  fileTypes: DownloadFileTypeTotalsDTO[]
  items: DownloadPaperReportRowDTO[]
}

export interface DownloadPaperEventsDTO {
  total: number
  items: DownloadReportRowDTO[]
}

export interface DownloadReportFilterOptionDTO<T extends number | string> {
  title: string
  value: T
}

export interface DownloadReportClassificationOptionDTO extends DownloadReportFilterOptionDTO<number> {
  boardIds: number[]
}

export interface DownloadReportFiltersDTO {
  todayUtc?: string
  boards: DownloadReportFilterOptionDTO<number>[]
  classifications: DownloadReportClassificationOptionDTO[]
  fileTypes: DownloadReportFilterOptionDTO<string>[]
  channels?: DownloadReportFilterOptionDTO<DownloadReportChannel>[]
}
