import type { ExamExportFileType } from '@/types'

export interface ExamExportFormat {
  fileType: ExamExportFileType
  /** The format's name on the download rows. */
  label: string
  /** The extension shown on the file icon. */
  badge: string
  /** A Vuetify theme color. */
  color: string
  /** One line on what the file is good for, shown under the name. */
  summary: string
  /** Short description for the quiz detail download card. */
  shortSummary: string
}

// The three files gamatrain-back's `exams/export` generates from a quiz. Colors are theme colors, not the
// Office brand ones, so the page stays on the project palette.
export const examExportFormats: ExamExportFormat[] = [
  { fileType: 'Pdf', label: 'PDF', badge: 'PDF', color: 'lightError', shortSummary: 'Print-ready', summary: 'Print-ready · answer key' },
  { fileType: 'Word', label: 'Word', badge: 'DOCX', color: 'blue500', shortSummary: 'Editable', summary: 'Editable · answer key' },
  { fileType: 'PowerPoint', label: 'PowerPoint', badge: 'PPTX', color: 'warning500', shortSummary: 'Slides', summary: 'Slides with answers' },
]
