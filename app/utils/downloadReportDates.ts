import type { DownloadReportRange } from '@/types/downloadReport'

const dateFormatter = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeZone: 'UTC' })

export const formatDownloadReportRange = ({ from, to }: DownloadReportRange) =>
  dateFormatter.formatRange(new Date(`${from}T00:00:00Z`), new Date(`${to}T00:00:00Z`))
