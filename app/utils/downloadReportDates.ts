import type { DownloadReportRange } from '@/types/downloadReport'

export const maxDownloadReportDays = 366

const millisecondsPerDay = 86_400_000
const dateFormatter = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeZone: 'UTC' })

export const exceedsDownloadReportRange = ({ from, to }: DownloadReportRange) =>
  Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`) >= maxDownloadReportDays * millisecondsPerDay

export const formatDownloadReportRange = ({ from, to }: DownloadReportRange) =>
  dateFormatter.formatRange(new Date(`${from}T00:00:00Z`), new Date(`${to}T00:00:00Z`))
